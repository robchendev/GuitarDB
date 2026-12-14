using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.DTOs;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class RevisionTests : ApiTest
{
  [Theory]
  [InlineData("guitars", "guitarId")]
  [InlineData("brands", "brandId")]
  [InlineData("luthiers", "luthierId")]
  [InlineData("guitarists", "guitaristId")]
  public async Task Valid_creations_and_updates_publish_atomically_with_immutable_history(string type, string key)
  {
    using var author = await Member();
    var first = await Submit(author, type);
    Assert.Equal("Committed", first.GetProperty("status").GetString());
    Assert.Equal(1, first.GetProperty("version").GetInt32());
    var id = first.GetProperty(key).GetInt32();
    var updated = await Submit(author, type, new
    {
      name = "Changed name",
      description = "Changed description",
      comment = "Explain update",
      baseRevisionId = first.GetProperty("id").GetInt32()
    }, id);
    Assert.Equal(2, updated.GetProperty("version").GetInt32());
    Assert.Equal(first.GetProperty("id").GetInt32(), updated.GetProperty("parentRevisionId").GetInt32());
    var entity = await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/{id}", Ct));
    Assert.Equal("Changed name", entity.GetProperty("name").GetString());
    var historical = await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/revisions/{first.GetProperty("id")}", Ct));
    Assert.Equal("Test model", historical.GetProperty("name").GetString());
    var history = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/{type}/{id}/revisions", Ct));
    Assert.Equal(2, history.Length);
    Assert.All(history, r => Assert.Equal("Committed", r.GetProperty("status").GetString()));
    await Status(await author.PatchAsJsonAsync($"/api/{type}/revisions/{first.GetProperty("id")}/edit",
      Content(), Ct), HttpStatusCode.NotFound);
    await Status(await author.PostAsJsonAsync($"/api/{type}/{id}/create-revision", new
    {
      name = "Stale edit",
      comment = "Stale update",
      baseRevisionId = first.GetProperty("id").GetInt32()
    }, Ct), HttpStatusCode.Conflict);
    Assert.Equal("Changed name", (await Read<JsonElement>(await Anonymous.GetAsync($"/api/{type}/{id}", Ct))).GetProperty("name").GetString());
  }

  [Theory]
  [InlineData("guitars", "guitarId")]
  [InlineData("brands", "brandId")]
  [InlineData("luthiers", "luthierId")]
  [InlineData("guitarists", "guitaristId")]
  public async Task Private_drafts_stay_owner_only_and_submit_using_the_current_base(string type, string key)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var draft = await Read<JsonElement>(await author.PostAsJsonAsync($"/api/{type}/create?draft=true",
      Content("Private name"), Ct));
    var draftId = draft.GetProperty("id").GetInt32();
    Assert.Equal("Draft", draft.GetProperty("status").GetString());
    foreach (var reader in new[] { Anonymous, moderator })
      await Status(await reader.GetAsync($"/api/{type}/revisions/{draftId}", Ct), HttpStatusCode.NotFound);
    var recent = await Read<JsonElement[]>(await Anonymous.GetAsync("/api/revisions/recent", Ct));
    Assert.DoesNotContain(recent, r => r.GetProperty("id").GetInt32() == draftId);
    await Status(await author.PatchAsJsonAsync($"/api/{type}/revisions/{draftId}/edit",
      Content("Missing draft token"), Ct), HttpStatusCode.BadRequest);
    var saved = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/{type}/revisions/{draftId}/edit",
      Content("Private name", rowVersion: draft.GetProperty("rowVersion").GetUInt32()), Ct));
    await Status(await author.PatchAsJsonAsync($"/api/{type}/revisions/{draftId}/edit",
      Content("Stale save", rowVersion: draft.GetProperty("rowVersion").GetUInt32()), Ct), HttpStatusCode.Conflict);
    var published = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/{type}/revisions/{draftId}/edit?submit=true",
      Content("Published name", rowVersion: saved.GetProperty("rowVersion").GetUInt32()), Ct));
    Assert.Equal(draftId, published.GetProperty("id").GetInt32());
    Assert.Equal("Committed", published.GetProperty("status").GetString());
    Assert.True(published.GetProperty(key).GetInt32() > 0);
    Assert.Empty(await Read<JsonElement[]>(await author.GetAsync("/api/revisions/drafts", Ct)));
  }

  [Fact]
  public async Task Lock_revocation_and_pause_block_publication_but_allow_owner_draft_saves()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var initial = await Submit(author, "brands");
    var id = initial.GetProperty("brandId").GetInt32();
    var entityLock = await Read<EntityLockDto>(await Anonymous.GetAsync($"/api/moderation/entities/Brand/{id}", Ct));
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/entities/Brand/{id}",
      entityLock with { IsLocked = true }, Ct), HttpStatusCode.OK);
    var input = new { name = "Locked update", comment = "Explain change", baseRevisionId = initial.GetProperty("id").GetInt32() };
    var blocked = await author.PostAsJsonAsync($"/api/brands/{id}/create-revision", input, Ct);
    Assert.False(blocked.IsSuccessStatusCode);
    var draft = await Read<JsonElement>(await author.PostAsJsonAsync($"/api/brands/{id}/create-revision?draft=true", input, Ct));
    await InDatabase(async db =>
    {
      (await db.Users.SingleAsync(u => u.UserName == "Author", Ct)).CanEdit = false;
      (await db.ModerationSettings.SingleAsync(Ct)).EditingPaused = true;
      await db.SaveChangesAsync(Ct);
    });
    var saved = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/brands/revisions/{draft.GetProperty("id")}/edit",
      Content("Retained private work", rowVersion: draft.GetProperty("rowVersion").GetUInt32()), Ct));
    Assert.Equal("Draft", saved.GetProperty("status").GetString());
    Assert.False((await author.PatchAsJsonAsync($"/api/brands/revisions/{draft.GetProperty("id")}/edit?submit=true",
      Content("Retained private work", rowVersion: saved.GetProperty("rowVersion").GetUInt32()), Ct)).IsSuccessStatusCode);
    var correction = await Submit(moderator, "brands", new
    {
      name = "Moderator correction",
      comment = "Correction",
      baseRevisionId = initial.GetProperty("id").GetInt32()
    }, id);
    Assert.Equal("Committed", correction.GetProperty("status").GetString());
    Assert.Equal("Moderator correction", (await Read<JsonElement>(await Anonymous.GetAsync($"/api/brands/{id}", Ct))).GetProperty("name").GetString());
  }

  [Fact]
  public async Task Recent_changes_are_public_but_review_state_is_staff_only_and_preserves_commit_metadata()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var snapshot = await Submit(author, "brands");
    var id = snapshot.GetProperty("id").GetInt32();
    var changes = await Read<JsonElement[]>(await Anonymous.GetAsync("/api/revisions/recent", Ct));
    Assert.Equal(id, Assert.Single(changes).GetProperty("id").GetInt32());
    Assert.False(changes[0].TryGetProperty("reviewedAt", out _));
    await Status(await author.GetAsync("/api/revisions/recent?reviewed=false", Ct), HttpStatusCode.Forbidden);
    await Status(await author.PostAsJsonAsync($"/api/revisions/{id}/reviewed",
      new { rowVersion = snapshot.GetProperty("rowVersion").GetUInt32() }, Ct), HttpStatusCode.Forbidden);
    await Status(await moderator.PostAsJsonAsync($"/api/revisions/{id}/reviewed",
      new { rowVersion = snapshot.GetProperty("rowVersion").GetUInt32() }, Ct), HttpStatusCode.OK);
    Assert.Empty(await Read<JsonElement[]>(await moderator.GetAsync("/api/revisions/recent?reviewed=false", Ct)));
    var reviewed = Assert.Single(await Read<JsonElement[]>(await moderator.GetAsync("/api/revisions/recent?reviewed=true", Ct)));
    Assert.Equal("Committed", reviewed.GetProperty("status").GetString());
    Assert.Equal(snapshot.GetProperty("updatedAt").GetString(), reviewed.GetProperty("updatedAt").GetString());
    Assert.Equal(1, reviewed.GetProperty("version").GetInt32());
    await Status(await Anonymous.GetAsync("/api/moderation/audit", Ct), HttpStatusCode.Unauthorized);
  }

  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  [InlineData("guitarists")]
  public async Task Invalid_content_leaves_public_entities_and_history_unchanged(string type)
  {
    using var author = await Member();
    await Status(await author.PostAsJsonAsync($"/api/{type}/create", new
    {
      name = "Invalid country",
      comment = "Invalid",
      countryId = "ZZ"
    }, Ct), HttpStatusCode.BadRequest);
    await InDatabase(async db => Assert.Equal(0, await db.RevisionMetadatas.CountAsync(Ct)));
    await Status(await author.PostAsJsonAsync($"/api/{type}/create",
      new { name = "", comment = "Invalid" }, Ct), HttpStatusCode.BadRequest);
  }

  private static CancellationToken Ct => TestContext.Current.CancellationToken;
}
