using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class QueryAndDeletionTests : ApiTest
{
  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Catalog_queries_search_case_insensitively_page_stably_and_return_counts(string type)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var ids = new List<int>();
    foreach (var name in new[] { "Alpha model", "Beta model", "Alpha other" })
      ids.Add((await Approve(moderator, type, await Submit(author, type, Content(name)))).GetProperty("id").GetInt32());
    var response = await Anonymous.GetAsync($"/api/{type}?name=ALPHA&page=1&pageSize=1", cancellationToken: TestContext.Current.CancellationToken);
    var first = await Read<JsonElement[]>(response);
    Assert.Equal(ids[2], Assert.Single(first).GetProperty("id").GetInt32());
    var pagination = JsonSerializer.Deserialize<JsonElement>(response.Headers.GetValues("Pagination").Single());
    Assert.Equal(2, pagination.GetProperty("totalItems").GetInt32());
    Assert.Equal(2, pagination.GetProperty("totalPages").GetInt32());
    Assert.Equal(1, pagination.GetProperty("itemsPerPage").GetInt32());
    Assert.Equal(ids[0], Assert.Single(await Read<JsonElement[]>(await Anonymous.GetAsync(
      $"/api/{type}?name=alpha&page=2&pageSize=1", cancellationToken: TestContext.Current.CancellationToken))).GetProperty("id").GetInt32());
    Assert.Empty(await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/{type}?name=no-match", cancellationToken: TestContext.Current.CancellationToken)));
    Assert.Empty(await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/{type}?page=2147483647&pageSize=50", cancellationToken: TestContext.Current.CancellationToken)));
    await Status(await Anonymous.GetAsync($"/api/{type}/{int.MaxValue}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    await Status(await Anonymous.GetAsync($"/api/{type}/{int.MaxValue}/revisions", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
  }

  [Fact]
  public async Task Malformed_paging_is_bad_request_instead_of_server_error()
  {
    var queries = new[] { "page=0", "page=-1", "page=oops", "pageSize=0", "pageSize=51", "page=2147483648" };
    foreach (var type in new[] { "guitars", "brands", "luthiers", "users" })
      foreach (var query in queries)
      {
        using var response = await Anonymous.GetAsync($"/api/{type}?{query}", cancellationToken: TestContext.Current.CancellationToken);
        Assert.True(response.StatusCode == HttpStatusCode.BadRequest,
          $"{type}?{query} returned {(int)response.StatusCode}: {await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken)}");
      }
  }

  [Fact]
  public async Task Combined_histories_project_all_types_scope_private_revisions_and_filter_valid_statuses()
  {
    var registered = await Register();
    using var author = Client(registered.Token);
    using var other = await Member("Other");
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    foreach (var type in new[] { "guitars", "brands", "luthiers" })
    {
      await Approve(moderator, type, await Submit(author, type));
      await Submit(author, type, Content("Pending model"));
      var rejected = await Submit(author, type, Content("Rejected model"));
      await Status(await moderator.PostAsync($"/api/revisions/{rejected.GetProperty("id")}/reject", null, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    }
    await Submit(other, "guitars", Content("Other user's model"));
    var all = await Read<JsonElement[]>(await author.GetAsync($"/api/users/{registered.Id}/revisions", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(9, all.Length);
    Assert.Equal(new[] { "Brand", "Guitar", "Luthier" }, all.Select(r => r.GetProperty("entityType").GetString()).Distinct().Order());
    Assert.All(all, item => Assert.Equal("Author", item.GetProperty("createdBy").GetString()));
    Assert.Equal(all.Select(r => r.GetProperty("id").GetInt32()).OrderDescending(), all.Select(r => r.GetProperty("id").GetInt32()));
    foreach (var reader in new[] { other, admin })
      await Status(await reader.GetAsync($"/api/users/{registered.Id}/revisions", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await Anonymous.GetAsync($"/api/users/{registered.Id}/revisions", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    Assert.Equal(9, (await Read<JsonElement[]>(await moderator.GetAsync($"/api/users/{registered.Id}/revisions", cancellationToken: TestContext.Current.CancellationToken))).Length);
    var committed = await Read<JsonElement[]>(await other.GetAsync($"/api/revisions/committed/{registered.Id}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(3, committed.Length);
    Assert.All(committed, item => Assert.Equal("Committed", item.GetProperty("status").GetString()));
    var filtered = await Read<JsonElement[]>(await author.GetAsync($"/api/users/{registered.Id}/revisions?status=Pending,Rejected", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(6, filtered.Length);
    Assert.DoesNotContain(filtered, item => item.GetProperty("status").GetString() == "Committed");
    foreach (var invalid in new[] { "999", "NoSuchStatus", "Pending,999" })
      await Status(await author.GetAsync($"/api/users/{registered.Id}/revisions?status={invalid}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Status(await moderator.GetAsync($"/api/revisions/{int.MaxValue}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
  }

  [Fact]
  public async Task Guitar_deletion_detaches_history_and_forbidden_or_missing_deletes_preserve_data()
  {
    using var author = await Member();
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    var initial = await Submit(author, "guitars");
    var id = (await Approve(moderator, "guitars", initial)).GetProperty("id").GetInt32();
    await Status(await Anonymous.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await author.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await moderator.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await Anonymous.GetAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await admin.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    await Status(await Anonymous.GetAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    var snapshot = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/revisions/{initial.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(JsonValueKind.Null, snapshot.GetProperty("guitarId").ValueKind);
    Assert.Equal("Test model", snapshot.GetProperty("name").GetString());
    await Status(await admin.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await InDatabase(async db =>
    {
      Assert.Empty(await db.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Single(await db.GuitarRevisions.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(RevisionStatus.Committed, (await db.RevisionMetadatas.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).Status);
    });
  }

  [Fact]
  public async Task Referenced_luthier_cannot_be_deleted_and_conflict_preserves_catalog_and_history()
  {
    using var author = await Member();
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    var luthier = await Approve(moderator, "luthiers", await Submit(author, "luthiers"));
    var luthierId = luthier.GetProperty("id").GetInt32();
    var guitar = await Approve(moderator, "guitars", await Submit(author, "guitars", Content(luthierId: luthierId)));
    await Status(await admin.DeleteAsync($"/api/luthiers/{luthierId}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    var stillThere = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitar.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(luthierId, stillThere.GetProperty("luthier").GetProperty("id").GetInt32());
    await InDatabase(async db =>
    {
      Assert.Equal(1, await db.Luthiers.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(1, await db.Guitars.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(2, await db.RevisionMetadatas.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
    });
  }
}
