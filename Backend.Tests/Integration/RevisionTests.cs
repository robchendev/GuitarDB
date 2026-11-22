using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Entities.Catalog;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class RevisionTests : ApiTest
{
  [Theory]
  [InlineData("guitars", "guitarId")]
  [InlineData("brands", "brandId")]
  [InlineData("luthiers", "luthierId")]
  public async Task Initial_and_update_snapshots_commit_with_shared_keys_versions_and_audit_data(string type, string entityKey)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var pending = await Submit(author, type);
    var revisionId = pending.GetProperty("id").GetInt32();
    Assert.Equal("Pending", pending.GetProperty("status").GetString());
    Assert.Equal(JsonValueKind.Null, pending.GetProperty(entityKey).ValueKind);
    Assert.Equal(JsonValueKind.Null, pending.GetProperty("version").ValueKind);
    Assert.Equal(JsonValueKind.Null, pending.GetProperty("parentRevisionId").ValueKind);
    Assert.Equal("Author", pending.GetProperty("createdBy").GetString());
    Assert.True(pending.GetProperty("rowVersion").GetUInt32() > 0);
    Assert.Empty(await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/{type}", cancellationToken: TestContext.Current.CancellationToken)));
    var created = await Approve(moderator, type, pending);
    var entityId = created.GetProperty("id").GetInt32();
    var committed = await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/revisions/{revisionId}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(entityId, committed.GetProperty(entityKey).GetInt32());
    Assert.Equal("Committed", committed.GetProperty("status").GetString());
    Assert.Equal(1, committed.GetProperty("version").GetInt32());
    Assert.Equal("Reviewer", committed.GetProperty("updatedBy").GetString());
    Assert.Equal("Author", committed.GetProperty("createdBy").GetString());
    Assert.NotEqual(JsonValueKind.Null, committed.GetProperty("updatedAt").ValueKind);
    var update = await Submit(author, type, Content(description: "Updated content"), entityId);
    Assert.Equal(revisionId, update.GetProperty("parentRevisionId").GetInt32());
    Assert.Equal("Original description", (await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/{entityId}", cancellationToken: TestContext.Current.CancellationToken)))
      .GetProperty("description").GetString());
    var updateId = update.GetProperty("id").GetInt32();
    var originalVersion = update.GetProperty("rowVersion").GetUInt32();
    update = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/{type}/revisions/{updateId}/edit",
      Content(description: "Updated content", rowVersion: originalVersion, comment: "Added a source"),
      cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal("Added a source", update.GetProperty("comment").GetString());
    Assert.Equal("Updated content", update.GetProperty("description").GetString());
    Assert.Equal("Pending", update.GetProperty("status").GetString());
    Assert.NotEqual(originalVersion, update.GetProperty("rowVersion").GetUInt32());
    await Approve(moderator, type, update, entityId);
    var updated = await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/revisions/{update.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(2, updated.GetProperty("version").GetInt32());
    Assert.Equal(revisionId, updated.GetProperty("parentRevisionId").GetInt32());
    Assert.Equal("Updated content", (await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/{entityId}", cancellationToken: TestContext.Current.CancellationToken)))
      .GetProperty("description").GetString());
    await InDatabase(async db =>
    {
      Assert.Equal(2, await db.RevisionMetadatas.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
      var metadata = await db.RevisionMetadatas.Include(m => m.GuitarRevision)
        .Include(m => m.BrandRevision).Include(m => m.LuthierRevision).SingleAsync(m => m.Id == revisionId, cancellationToken: TestContext.Current.CancellationToken);
      Assert.Single(new object?[] { metadata.GuitarRevision, metadata.BrandRevision, metadata.LuthierRevision }.OfType<object>());
      Assert.NotNull(metadata.CreatedById);
      Assert.NotNull(metadata.UpdatedById);
    });
  }

  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Only_author_can_edit_pending_or_draft_and_terminal_snapshots_are_immutable(string type)
  {
    using var author = await Member();
    using var stranger = await Member("Stranger");
    using var moderator = await Member("Reviewer", "Moderator");
    foreach (var draft in new[] { false, true })
    {
      var pending = draft
        ? await Read<JsonElement>(await author.PostAsJsonAsync($"/api/{type}/create?draft=true", Content("", comment: ""), cancellationToken: TestContext.Current.CancellationToken))
        : await Submit(author, type, Content("Pending model"));
      var id = pending.GetProperty("id").GetInt32();
      if (draft)
      {
        Assert.Equal("Draft", pending.GetProperty("status").GetString());
        await Status(await moderator.GetAsync($"/api/{type}/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
        await Status(await stranger.GetAsync($"/api/{type}/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
        await Status(await moderator.GetAsync($"/api/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
      }
      var changedName = draft ? "Changed draft" : "Changed pending";
      var edit = Content(changedName, rowVersion: pending.GetProperty("rowVersion").GetUInt32());
      await Status(await Anonymous.PatchAsJsonAsync($"/api/{type}/revisions/{id}/edit", edit, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
      await Status(await stranger.PatchAsJsonAsync($"/api/{type}/revisions/{id}/edit", edit, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      await Status(await moderator.PatchAsJsonAsync($"/api/{type}/revisions/{id}/edit", edit, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      await Status(await author.PatchAsJsonAsync($"/api/{type}/revisions/{id}/edit", Content("Changed model"), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      var changed = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/{type}/revisions/{id}/edit", edit, cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(id, changed.GetProperty("id").GetInt32());
      Assert.Equal(changedName, changed.GetProperty("name").GetString());
      Assert.NotEqual(pending.GetProperty("rowVersion").GetUInt32(), changed.GetProperty("rowVersion").GetUInt32());
      if (draft)
      {
        var submitted = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/{type}/revisions/{id}/edit?submit=true",
          Content(changedName, rowVersion: changed.GetProperty("rowVersion").GetUInt32()), cancellationToken: TestContext.Current.CancellationToken));
        Assert.Equal("Pending", submitted.GetProperty("status").GetString());
        var review = await Read<JsonElement>(await moderator.GetAsync($"/api/{type}/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken));
        await Status(await moderator.PostAsJsonAsync($"/api/revisions/{id}/reject",
          new { rowVersion = review.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
      }
      else await Approve(moderator, type, changed);
      var terminal = await Read<JsonElement>(await author.GetAsync($"/api/{type}/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken));
      await Status(await author.PatchAsJsonAsync($"/api/{type}/revisions/{id}/edit",
        Content("Forbidden replacement", rowVersion: terminal.GetProperty("rowVersion").GetUInt32()), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      var after = await Read<JsonElement>(await author.GetAsync($"/api/{type}/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken));
      Assert.True(JsonElement.DeepEquals(terminal, after));
    }
    Assert.Single(await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/{type}", cancellationToken: TestContext.Current.CancellationToken)));
  }

  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Visibility_and_histories_respect_author_moderator_and_committed_only_rules(string type)
  {
    using var author = await Member();
    using var stranger = await Member("Stranger");
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    var first = await Submit(author, type);
    var id = first.GetProperty("id").GetInt32();
    foreach (var reader in new[] { Anonymous, stranger })
      await Status(await reader.GetAsync($"/api/{type}/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    await Status(await admin.GetAsync($"/api/{type}/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await moderator.GetAsync($"/api/{type}/revisions/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    var entityId = (await Approve(moderator, type, first)).GetProperty("id").GetInt32();
    var pending = await Submit(author, type, Content(description: "Pending update"), entityId);
    var historyResponse = await Anonymous.GetAsync($"/api/{type}/{entityId}/revisions", cancellationToken: TestContext.Current.CancellationToken);
    var history = await Read<JsonElement[]>(historyResponse);
    Assert.Single(history);
    Assert.Equal("Committed", history[0].GetProperty("status").GetString());
    Assert.Equal("Test model", historyResponse.Headers.GetValues($"{type switch { "guitars" => "Guitar", "brands" => "Brand", _ => "Luthier" }}-Name").Single());
    Assert.Equal(2, (await Read<JsonElement[]>(await moderator.GetAsync($"/api/{type}/{entityId}/revisions", cancellationToken: TestContext.Current.CancellationToken))).Length);
    Assert.Single(await Read<JsonElement[]>(await moderator.GetAsync($"/api/{type}/{entityId}/revisions?committedOnly=true", cancellationToken: TestContext.Current.CancellationToken)));
    await Status(await moderator.PostAsJsonAsync($"/api/revisions/{pending.GetProperty("id")}/reject",
      new { rowVersion = pending.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Equal("Original description", (await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/{entityId}", cancellationToken: TestContext.Current.CancellationToken)))
      .GetProperty("description").GetString());
  }

  [Fact]
  public async Task Private_draft_lists_and_discard_enforce_owner_and_latest_version()
  {
    var ct = TestContext.Current.CancellationToken;
    using var author = await Member();
    using var reviewer = await Member("Administrator", "Admin");
    var created = await Read<JsonElement>(await author.PostAsJsonAsync("/api/brands/create?draft=true", Content("Private draft"), ct));
    var id = created.GetProperty("id").GetInt32();
    var version = created.GetProperty("rowVersion").GetUInt32();
    var list = await Read<JsonElement[]>(await author.GetAsync("/api/revisions/drafts", ct));
    Assert.Equal(id, Assert.Single(list).GetProperty("id").GetInt32());
    Assert.Empty(await Read<JsonElement[]>(await reviewer.GetAsync("/api/revisions/drafts", ct)));

    async Task Discard(HttpClient client, uint rowVersion, HttpStatusCode status)
    {
      using var request = new HttpRequestMessage(HttpMethod.Delete, $"/api/revisions/{id}/draft")
      {
        Content = JsonContent.Create(new { rowVersion })
      };
      await Status(await client.SendAsync(request, ct), status);
    }

    await Discard(reviewer, version, HttpStatusCode.NotFound);
    var edited = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/brands/revisions/{id}/edit",
      Content("Reopened draft", rowVersion: version), ct));
    await Discard(author, version, HttpStatusCode.Conflict);
    var live = await Read<JsonElement>(await author.GetAsync($"/api/brands/revisions/{id}", ct));
    Assert.Equal("Reopened draft", live.GetProperty("name").GetString());
    await Discard(author, edited.GetProperty("rowVersion").GetUInt32(), HttpStatusCode.NoContent);
    Assert.Empty(await Read<JsonElement[]>(await author.GetAsync("/api/revisions/drafts", ct)));
    await InDatabase(async db =>
    {
      Assert.False(await db.RevisionMetadatas.AnyAsync(item => item.Id == id, ct));
      Assert.False(await db.BrandRevisions.AnyAsync(item => item.Id == id, ct));
    });
  }

  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Stale_edits_approvals_and_sibling_rebasing_preserve_versions_without_partial_writes(string type)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var initial = await Submit(author, type);
    var entityId = (await Approve(moderator, type, initial)).GetProperty("id").GetInt32();
    var first = await Submit(author, type, Content(description: "First update"), entityId);
    var sibling = await Submit(author, type, Content(description: "Sibling update"), entityId);
    var siblingId = sibling.GetProperty("id").GetInt32();
    var edited = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/{type}/revisions/{first.GetProperty("id")}/edit",
      Content(description: "Edited first", rowVersion: first.GetProperty("rowVersion").GetUInt32()), cancellationToken: TestContext.Current.CancellationToken));
    await Status(await author.PatchAsJsonAsync($"/api/{type}/revisions/{first.GetProperty("id")}/edit",
      Content(description: "Stale edit", rowVersion: first.GetProperty("rowVersion").GetUInt32()), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    await Status(await moderator.PostAsJsonAsync($"/api/{type}/{entityId}/revisions/{first.GetProperty("id")}/approve",
      new { rowVersion = first.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    await Status(await moderator.PostAsJsonAsync($"/api/revisions/{first.GetProperty("id")}/reject",
      new { rowVersion = first.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    Assert.Equal("Pending", (await Read<JsonElement>(await moderator.GetAsync($"/api/{type}/revisions/{first.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken)))
      .GetProperty("status").GetString());
    Assert.Equal("Original description", (await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/{entityId}", cancellationToken: TestContext.Current.CancellationToken)))
      .GetProperty("description").GetString());
    await Approve(moderator, type, edited, entityId);
    var rebased = await Read<JsonElement>(await author.GetAsync($"/api/{type}/revisions/{siblingId}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(first.GetProperty("id").GetInt32(), rebased.GetProperty("parentRevisionId").GetInt32());
    Assert.NotEqual(sibling.GetProperty("rowVersion").GetUInt32(), rebased.GetProperty("rowVersion").GetUInt32());
    await Status(await moderator.PostAsJsonAsync($"/api/{type}/{entityId}/revisions/{siblingId}/approve",
      new { rowVersion = sibling.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    await Approve(moderator, type, rebased, entityId);
    var final = await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/revisions/{siblingId}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(3, final.GetProperty("version").GetInt32());
    await Status(await moderator.PostAsJsonAsync($"/api/{type}/{entityId}/revisions/{siblingId}/approve",
      new { rowVersion = final.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    Assert.Equal("Sibling update", (await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/{entityId}", cancellationToken: TestContext.Current.CancellationToken)))
      .GetProperty("description").GetString());
  }

  [Theory]
  [InlineData("guitars", "")]
  [InlineData("brands", "   ")]
  [InlineData("luthiers", " \r\n ")]
  public async Task Blank_description_noops_do_not_create_metadata(string type, string? blank)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var initial = await Submit(author, type, Content(description: null));
    var id = (await Approve(moderator, type, initial)).GetProperty("id").GetInt32();
    await Status(await author.PostAsJsonAsync($"/api/{type}/{id}/create-revision", Content(description: blank), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await InDatabase(async db => Assert.Equal(1, await db.RevisionMetadatas.CountAsync(cancellationToken: TestContext.Current.CancellationToken)));
    Assert.Equal(JsonValueKind.Null, (await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/{id}", cancellationToken: TestContext.Current.CancellationToken)))
      .GetProperty("description").ValueKind);
  }

  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Invalid_content_rejects_required_length_country_and_foreign_key_inputs_without_orphans(string type)
  {
    using var author = await Member();
    var invalid = new[]
    {
      Content(" "), Content(new string('n', 101)), Content(description: new string('d', 2001)),
      Content(comment: ""), Content(comment: new string('c', 301)), Content(countryId: "X"),
      Content(countryId: "ZZ")
    };
    foreach (var input in invalid)
      await Status(await author.PostAsJsonAsync($"/api/{type}/create", input, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    if (type == "guitars")
    {
      await Status(await author.PostAsJsonAsync("/api/guitars/create", Content(luthierId: int.MaxValue), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      await Status(await author.PostAsJsonAsync("/api/guitars/create", Content(brandId: int.MaxValue), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      await Status(await author.PostAsJsonAsync("/api/guitars/create", Content(brandId: 0), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    }
    await InDatabase(async db => Assert.Empty(await db.RevisionMetadatas.ToListAsync(cancellationToken: TestContext.Current.CancellationToken)));
    var accepted = await Submit(author, type, Content(countryId: null));
    Assert.Equal(JsonValueKind.Null, accepted.GetProperty("country").ValueKind);
  }

  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Diff_is_order_independent_validates_identity_access_and_represents_removed_fields(string type)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    await InDatabase(async db =>
    {
      db.Countries.Add(new Country { Id = "US", Name = "United States" });
      await db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
    });
    var initial = await Submit(author, type, Content(countryId: "US"));
    var id = (await Approve(moderator, type, initial)).GetProperty("id").GetInt32();
    var next = await Submit(author, type, Content(description: null), id);
    var diffPath = $"/api/{type}/{id}/revisions/diff?revisionId1={initial.GetProperty("id")}&revisionId2={next.GetProperty("id")}";
    await Status(await Anonymous.GetAsync(diffPath, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    var diff = await Read<JsonElement>(await author.GetAsync(diffPath, cancellationToken: TestContext.Current.CancellationToken));
    var reverse = await Read<JsonElement>(await author.GetAsync(
      $"/api/{type}/{id}/revisions/diff?revisionId1={next.GetProperty("id")}&revisionId2={initial.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.True(JsonElement.DeepEquals(diff, reverse));
    var changes = diff.GetProperty("changes");
    Assert.Equal("Original description", changes.GetProperty("description").GetProperty("old").GetString());
    Assert.Equal(JsonValueKind.Null, changes.GetProperty("description").GetProperty("new").ValueKind);
    Assert.Equal("US", changes.GetProperty("country").GetProperty("old").GetProperty("id").GetString());
    Assert.Equal(JsonValueKind.Null, changes.GetProperty("country").GetProperty("new").ValueKind);
    var other = await Submit(author, type, Content("Other model"));
    foreach (var pair in new[]
    {
      (initial.GetProperty("id").GetInt32(), initial.GetProperty("id").GetInt32()),
      (initial.GetProperty("id").GetInt32(), int.MaxValue),
      (initial.GetProperty("id").GetInt32(), other.GetProperty("id").GetInt32())
    })
      await Status(await author.GetAsync($"/api/{type}/{id}/revisions/diff?revisionId1={pair.Item1}&revisionId2={pair.Item2}", cancellationToken: TestContext.Current.CancellationToken),
        HttpStatusCode.BadRequest);
  }
}
