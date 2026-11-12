using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Data;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;

namespace Backend.Tests.Integration;

public sealed class TransactionTests : ApiTest
{
  private readonly ApprovalBarrier barrier = new();
  protected override void ConfigureServices(IServiceCollection services)
    => services.AddDbContext<DataContext>(options => options.AddInterceptors(barrier));

  [Theory]
  [InlineData("guitars", "guitar_revisions")]
  [InlineData("brands", "brand_revisions")]
  [InlineData("luthiers", "luthier_revisions")]
  public async Task Snapshot_write_failure_rolls_back_metadata_and_returns_logged_generic_production_error(string type, string table)
  {
    using var author = await Member();
    await InDatabase(db => db.Database.ExecuteSqlRawAsync($"""
      CREATE FUNCTION fail_snapshot() RETURNS trigger LANGUAGE plpgsql AS
      $$ BEGIN RAISE EXCEPTION 'injected private snapshot failure'; END $$;
      CREATE TRIGGER fail_snapshot BEFORE INSERT ON {table} FOR EACH ROW EXECUTE FUNCTION fail_snapshot();
      """));
    var response = await author.PostAsJsonAsync($"/api/{type}/create", Content());
    await Status(response, HttpStatusCode.InternalServerError);
    var body = await Read<JsonElement>(response, HttpStatusCode.InternalServerError);
    Assert.Equal("An unexpected server error occurred.", body.GetProperty("message").GetString());
    Assert.Equal(JsonValueKind.Null, body.GetProperty("details").ValueKind);
    Assert.DoesNotContain("private snapshot", body.GetRawText());
    Assert.Contains(Factory.Logs.Exceptions, error => error.ToString().Contains("injected private snapshot failure"));
    await InDatabase(async db =>
    {
      Assert.Empty(await db.RevisionMetadatas.ToListAsync());
      Assert.Empty(await db.GuitarRevisions.ToListAsync());
      Assert.Empty(await db.BrandRevisions.ToListAsync());
      Assert.Empty(await db.LuthierRevisions.ToListAsync());
      Assert.Empty(await db.Guitars.ToListAsync());
    });
  }

  [Fact]
  public async Task Failure_after_catalog_insert_rolls_back_approval_and_snapshot_link()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var snapshot = await Submit(author, "guitars");
    await InDatabase(db => db.Database.ExecuteSqlRawAsync($"""
      CREATE FUNCTION fail_commit() RETURNS trigger LANGUAGE plpgsql AS
      $$ BEGIN IF NEW.status = {(int)RevisionStatus.Committed} THEN RAISE EXCEPTION 'injected approval failure'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER fail_commit BEFORE UPDATE ON revision_metadatas FOR EACH ROW EXECUTE FUNCTION fail_commit();
      """));
    await Status(await moderator.PostAsJsonAsync($"/api/guitars/revisions/{snapshot.GetProperty("id")}/approve",
      new { rowVersion = snapshot.GetProperty("rowVersion").GetUInt32() }), HttpStatusCode.InternalServerError);
    await InDatabase(async db =>
    {
      Assert.Empty(await db.Guitars.ToListAsync());
      Assert.Null((await db.GuitarRevisions.SingleAsync()).GuitarId);
      var metadata = await db.RevisionMetadatas.SingleAsync();
      Assert.Equal(RevisionStatus.Pending, metadata.Status);
      Assert.Null(metadata.Version);
      Assert.Null(metadata.UpdatedById);
    });
  }

  [Theory]
  [InlineData("password")]
  [InlineData("username")]
  [InlineData("roles")]
  public async Task Identity_failure_rolls_back_password_username_and_role_mutations(string action)
  {
    using var admin = await Member("Administrator", "Admin");
    using var target = await Member("Target");
    string? hash = null, stamp = null;
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(u => u.UserName == "Target");
      hash = user.PasswordHash; stamp = user.SecurityStamp;
      await db.Database.ExecuteSqlRawAsync("""
        CREATE FUNCTION fail_identity_update() RETURNS trigger LANGUAGE plpgsql AS
        $$ BEGIN IF NEW.updated_by_id IS NOT NULL THEN RAISE EXCEPTION 'injected identity update failure'; END IF; RETURN NEW; END $$;
        CREATE TRIGGER fail_identity_update BEFORE UPDATE ON "AspNetUsers"
        FOR EACH ROW EXECUTE FUNCTION fail_identity_update();
        """);
    });
    var response = action switch
    {
      "password" => await target.PostAsJsonAsync("/api/account/change-password",
        new { currentPassword = Password, newPassword = "Replacement-password-42", confirmNewPassword = "Replacement-password-42" }),
      "username" => await target.PostAsJsonAsync("/api/account/change-username", new { newUsername = "Renamed", password = Password }),
      _ => await admin.PostAsync("/api/admin/edit-roles/Target?roles=Moderator", null)
    };
    await Status(response, HttpStatusCode.InternalServerError);
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(u => u.UserName == "Target");
      Assert.Equal(hash, user.PasswordHash);
      Assert.Equal(stamp, user.SecurityStamp);
      Assert.Null(user.UsernameUpdatedAt);
      Assert.Empty(await db.UserRoles.Where(r => r.UserId == user.Id).ToListAsync());
    });
    await Login("Target");
    await Status(await target.GetAsync("/api/account/checkAuth"), HttpStatusCode.OK);
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task Concurrent_duplicate_or_overlapping_approvals_cannot_both_commit(bool sameRevision)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var initial = await Submit(author, "guitars");
    var id = (await Approve(moderator, "guitars", initial)).GetProperty("id").GetInt32();
    var first = await Submit(author, "guitars", Content(description: "First concurrent update"), id);
    var second = sameRevision ? first : await Submit(author, "guitars", Content(description: "Second concurrent update"), id);
    barrier.Enable();
    Task<HttpResponseMessage> Send(JsonElement snapshot) => moderator.PostAsJsonAsync(
      $"/api/guitars/{id}/revisions/{snapshot.GetProperty("id")}/approve",
      new { rowVersion = snapshot.GetProperty("rowVersion").GetUInt32() });
    var responses = await Task.WhenAll(Send(first), Send(second)).WaitAsync(TimeSpan.FromSeconds(30));
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Conflict);
    await InDatabase(async db =>
    {
      Assert.Single(await db.Guitars.ToListAsync());
      Assert.Equal(2, await db.RevisionMetadatas.CountAsync(m => m.Status == RevisionStatus.Committed));
      Assert.Equal(new int?[] { 1, 2 }, await db.RevisionMetadatas.Where(m => m.Status == RevisionStatus.Committed)
        .OrderBy(m => m.Version).Select(m => m.Version).ToArrayAsync());
      var current = await db.Guitars.SingleAsync();
      Assert.Contains(current.Description, new[] { "First concurrent update", "Second concurrent update" });
      if (!sameRevision)
      {
        var pending = await db.RevisionMetadatas.SingleAsync(m => m.Status == RevisionStatus.Pending);
        Assert.Equal((await db.RevisionMetadatas.SingleAsync(m => m.Version == 2)).Id, pending.ParentRevisionId);
      }
    });
  }

  private sealed class ApprovalBarrier : DbCommandInterceptor
  {
    private readonly TaskCompletionSource release = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private int arrivals;
    private volatile bool enabled;
    public void Enable() => enabled = true;

    public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
      DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result,
      CancellationToken cancellationToken = default)
    {
      if (enabled && command.CommandText.Contains("UPDATE revision_metadatas", StringComparison.Ordinal))
      {
        if (Interlocked.Increment(ref arrivals) == 2)
        {
          enabled = false;
          release.TrySetResult();
        }
        await release.Task.WaitAsync(TimeSpan.FromSeconds(20), cancellationToken);
      }
      return result;
    }
  }
}
