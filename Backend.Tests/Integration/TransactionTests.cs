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
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Snapshot_write_failure_rolls_back_metadata_and_returns_logged_generic_production_error(string type)
  {
    using var author = await Member();
    var trigger = type switch
    {
      "guitars" => "CREATE TRIGGER fail_snapshot BEFORE INSERT ON guitar_revisions FOR EACH ROW EXECUTE FUNCTION fail_snapshot();",
      "brands" => "CREATE TRIGGER fail_snapshot BEFORE INSERT ON brand_revisions FOR EACH ROW EXECUTE FUNCTION fail_snapshot();",
      "luthiers" => "CREATE TRIGGER fail_snapshot BEFORE INSERT ON luthier_revisions FOR EACH ROW EXECUTE FUNCTION fail_snapshot();",
      _ => throw new ArgumentOutOfRangeException(nameof(type))
    };
    await InDatabase(async db =>
    {
      await db.Database.ExecuteSqlRawAsync("""
        CREATE FUNCTION fail_snapshot() RETURNS trigger LANGUAGE plpgsql AS
        $$ BEGIN RAISE EXCEPTION 'injected private snapshot failure'; END $$;
        """, TestContext.Current.CancellationToken);
      await db.Database.ExecuteSqlRawAsync(trigger, TestContext.Current.CancellationToken);
    });
    var response = await author.PostAsJsonAsync($"/api/{type}/create", Content(), cancellationToken: TestContext.Current.CancellationToken);
    await Status(response, HttpStatusCode.InternalServerError);
    var body = await Read<JsonElement>(response, HttpStatusCode.InternalServerError);
    Assert.Equal("An unexpected server error occurred.", body.GetProperty("message").GetString());
    Assert.Equal(JsonValueKind.Null, body.GetProperty("details").ValueKind);
    Assert.DoesNotContain("private snapshot", body.GetRawText());
    Assert.Contains(Factory.Logs.Exceptions, error => error.ToString().Contains("injected private snapshot failure"));
    await InDatabase(async db =>
    {
      Assert.Empty(await db.RevisionMetadatas.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Empty(await db.GuitarRevisions.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Empty(await db.BrandRevisions.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Empty(await db.LuthierRevisions.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Empty(await db.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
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
      """, cancellationToken: TestContext.Current.CancellationToken));
    await Status(await moderator.PostAsJsonAsync($"/api/guitars/revisions/{snapshot.GetProperty("id")}/approve",
      new { rowVersion = snapshot.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.InternalServerError);
    await InDatabase(async db =>
    {
      Assert.Empty(await db.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Null((await db.GuitarRevisions.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).GuitarId);
      var metadata = await db.RevisionMetadatas.SingleAsync(cancellationToken: TestContext.Current.CancellationToken);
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
      var user = await db.Users.SingleAsync(u => u.UserName == "Target", cancellationToken: TestContext.Current.CancellationToken);
      hash = user.PasswordHash; stamp = user.SecurityStamp;
      await db.Database.ExecuteSqlRawAsync("""
        CREATE FUNCTION fail_identity_update() RETURNS trigger LANGUAGE plpgsql AS
        $$ BEGIN IF NEW.updated_by_id IS NOT NULL THEN RAISE EXCEPTION 'injected identity update failure'; END IF; RETURN NEW; END $$;
        CREATE TRIGGER fail_identity_update BEFORE UPDATE ON "AspNetUsers"
        FOR EACH ROW EXECUTE FUNCTION fail_identity_update();
        """, cancellationToken: TestContext.Current.CancellationToken);
    });
    var response = action switch
    {
      "password" => await target.PostAsJsonAsync("/api/account/change-password",
        new { currentPassword = Password, newPassword = "Replacement-password-42", confirmNewPassword = "Replacement-password-42" }, cancellationToken: TestContext.Current.CancellationToken),
      "username" => await target.PostAsJsonAsync("/api/account/change-username", new { newUsername = "Renamed", password = Password }, cancellationToken: TestContext.Current.CancellationToken),
      _ => await admin.PostAsync("/api/admin/edit-roles/Target?roles=Moderator", null, cancellationToken: TestContext.Current.CancellationToken)
    };
    await Status(response, HttpStatusCode.InternalServerError);
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(u => u.UserName == "Target", cancellationToken: TestContext.Current.CancellationToken);
      Assert.Equal(hash, user.PasswordHash);
      Assert.Equal(stamp, user.SecurityStamp);
      Assert.Null(user.UsernameUpdatedAt);
      Assert.Equal(new[] { "Normal" }, await db.UserRoles.Where(r => r.UserId == user.Id)
        .Select(r => r.Role.Name).ToArrayAsync(cancellationToken: TestContext.Current.CancellationToken));
    });
    await Login("Target");
    await Status(await target.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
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
      new { rowVersion = snapshot.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken);
    var responses = await Task.WhenAll(Send(first), Send(second)).WaitAsync(TimeSpan.FromSeconds(30), TestContext.Current.CancellationToken);
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Conflict);
    await InDatabase(async db =>
    {
      Assert.Single(await db.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(2, await db.RevisionMetadatas.CountAsync(m => m.Status == RevisionStatus.Committed, cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(new int?[] { 1, 2 }, await db.RevisionMetadatas.Where(m => m.Status == RevisionStatus.Committed)
        .OrderBy(m => m.Version).Select(m => m.Version).ToArrayAsync(cancellationToken: TestContext.Current.CancellationToken));
      var current = await db.Guitars.SingleAsync(cancellationToken: TestContext.Current.CancellationToken);
      Assert.Contains(current.Description, new[] { "First concurrent update", "Second concurrent update" });
      if (!sameRevision)
      {
        var pending = await db.RevisionMetadatas.SingleAsync(m => m.Status == RevisionStatus.Pending, cancellationToken: TestContext.Current.CancellationToken);
        Assert.Equal((await db.RevisionMetadatas.SingleAsync(m => m.Version == 2, cancellationToken: TestContext.Current.CancellationToken)).Id, pending.ParentRevisionId);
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
