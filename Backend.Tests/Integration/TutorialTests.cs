using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Common;
using Backend.DTOs;
using Backend.Entities;
using Backend.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class TutorialTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private static object Content(string name = "Fingerpicking", string body = "A simple picking pattern.", int[]? tags = null,
    string comment = "Explain tutorial", uint? rowVersion = null, int? baseRevisionId = null)
    => new { name, body, tagIds = tags ?? [], comment, rowVersion, baseRevisionId };
  private static async Task<TutorialRevisionSnapshotDto> Publish(HttpClient author, object? content = null)
    => await Read<TutorialRevisionSnapshotDto>(await author.PostAsJsonAsync("/api/tutorials", content ?? Content(), Ct));

  [Fact]
  public async Task Tag_management_requires_admin_at_controller_and_service_boundaries()
  {
    using var author = await Member();
    using var moderator = await Member("Moderator", "Moderator");
    using var admin = await Member("Administrator", "Admin");
    var tag = await Read<TutorialTagDto>(await admin.PostAsJsonAsync("/api/tutorialtags", new { name = "Managed tag" }, Ct),
      HttpStatusCode.Created);
    await Status(await Anonymous.PostAsJsonAsync("/api/tutorialtags", new { name = "Unauthorized tag" }, Ct), HttpStatusCode.Unauthorized);
    foreach (var denied in new[] { author, moderator })
    {
      await Status(await denied.PostAsJsonAsync("/api/tutorialtags", new { name = "Unauthorized tag" }, Ct), HttpStatusCode.Forbidden);
      await Status(await denied.PutAsJsonAsync($"/api/tutorialtags/{tag.Id}", new { name = "Unauthorized name", isGroupOnly = true }, Ct), HttpStatusCode.Forbidden);
      await Status(await denied.DeleteAsync($"/api/tutorialtags/{tag.Id}", Ct), HttpStatusCode.Forbidden);
    }
    await InDatabase(async db =>
    {
      var service = new TutorialTagService(db);
      foreach (var username in new[] { "Author", "Moderator" })
      {
        var actor = new RevisionActor((await db.Users.SingleAsync(user => user.UserName == username, Ct)).Id, true);
        var input = new TutorialTagInput { Name = "Unauthorized tag", IsGroupOnly = true };
        Assert.Equal((int)HttpStatusCode.Forbidden, (await service.SaveAsync(null, input, actor)).StatusCode);
        Assert.Equal((int)HttpStatusCode.Forbidden, (await service.SaveAsync(tag.Id, input, actor)).StatusCode);
        Assert.Equal((int)HttpStatusCode.Forbidden, (await service.DeleteAsync(tag.Id, actor)).StatusCode);
      }
    });
    var updated = await Read<TutorialTagDto>(await admin.PutAsJsonAsync($"/api/tutorialtags/{tag.Id}",
      new { name = "Admin group", isGroupOnly = true }, Ct));
    Assert.Equal("Admin group", updated.Name);
    Assert.True(updated.IsGroupOnly);
    var available = await Read<TutorialTagDto[]>(await Anonymous.GetAsync("/api/tutorialtags", Ct));
    Assert.Equal(updated, Assert.Single(available));
    await Status(await admin.DeleteAsync($"/api/tutorialtags/{tag.Id}", Ct), HttpStatusCode.NoContent);
  }

  [Fact]
  public async Task Drafts_publish_through_shared_lifecycle_preserving_tags_history_author_and_concurrency()
  {
    using var author = await Member();
    using var moderator = await Member("Moderator", "Moderator");
    using var admin = await Member("Administrator", "Admin");
    var tag = await Read<TutorialTagDto>(await admin.PostAsJsonAsync("/api/tutorialtags", new { name = "Fingerstyle" }, Ct),
      HttpStatusCode.Created);
    var draft = await Read<TutorialRevisionSnapshotDto>(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Content(tags: [tag.Id]), Ct));
    Assert.Equal("Draft", draft.Status);
    await Status(await moderator.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct), HttpStatusCode.NotFound);
    Assert.Empty(await Read<TutorialDto[]>(await Anonymous.GetAsync("/api/tutorials", Ct)));
    var committed = await Read<TutorialRevisionSnapshotDto>(await author.PatchAsJsonAsync(
      $"/api/tutorials/revisions/{draft.Id}?submit=true", Content(tags: [tag.Id], rowVersion: draft.RowVersion), Ct));
    var id = committed.TutorialId!.Value;
    Assert.Equal(1, committed.Version);
    Assert.Equal("Committed", committed.Status);
    Assert.Equal(tag.Id, Assert.Single(committed.Tags).Id);
    var entity = await Read<TutorialDto>(await Anonymous.GetAsync($"/api/tutorials/{id}", Ct));
    Assert.Equal("Author", entity.CreatedBy);
    Assert.Equal(draft.CreatedAt, entity.CreatedAt);
    Assert.Equal(committed.Id, entity.BaseRevisionId);
    const string markdown = "A  new\tpattern.  \n\n\nNext measure.\n\n```text\n  fret  string\t \n```\n";
    var updated = await Read<TutorialRevisionSnapshotDto>(await author.PostAsJsonAsync($"/api/tutorials/{id}/revisions",
      Content(body: markdown, baseRevisionId: committed.Id), Ct));
    Assert.Equal(2, updated.Version);
    Assert.Equal(markdown, GzipText.Decompress(updated.Body));
    Assert.Equal(markdown, GzipText.Decompress((await Read<TutorialDto>(await Anonymous.GetAsync($"/api/tutorials/{id}", Ct))).Body));
    Assert.Empty(updated.Tags);
    Assert.Equal(tag.Id, Assert.Single((await Read<TutorialRevisionSnapshotDto>(
      await Anonymous.GetAsync($"/api/tutorials/revisions/{committed.Id}", Ct))).Tags).Id);
    var diff = await Read<RevisionDiffDto>(await Anonymous.GetAsync(
      $"/api/tutorials/{id}/revisions/diff?revisionId1={committed.Id}&revisionId2={updated.Id}", Ct));
    Assert.Contains("body", diff.Changes.Keys);
    Assert.Contains("tags", diff.Changes.Keys);
    await Status(await author.PostAsJsonAsync($"/api/tutorials/{id}/revisions",
      Content(name: "Stale edit", baseRevisionId: committed.Id), Ct), HttpStatusCode.Conflict);
    var edit = await Read<TutorialRevisionSnapshotDto>(await author.PostAsJsonAsync($"/api/tutorials/{id}/revisions?draft=true",
      Content(name: "Private work", tags: [tag.Id], baseRevisionId: updated.Id), Ct));
    var saved = await Read<TutorialRevisionSnapshotDto>(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{edit.Id}",
      Content(name: "Saved work", rowVersion: edit.RowVersion), Ct));
    Assert.Empty(saved.Tags);
    await Status(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{edit.Id}",
      Content(name: "Stale work", rowVersion: edit.RowVersion), Ct), HttpStatusCode.Conflict);
    var entityLock = await Read<EntityLockDto>(await Anonymous.GetAsync($"/api/moderation/entities/Tutorial/{id}", Ct));
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/entities/Tutorial/{id}",
      entityLock with { IsLocked = true }, Ct), HttpStatusCode.OK);
    await Status(await author.PostAsJsonAsync($"/api/tutorials/{id}/revisions",
      Content(name: "Locked edit", body: "```tab\nwrist-thump: enabled\nthumb-slap: disabled\n---\n0.6.4\n```",
        baseRevisionId: updated.Id), Ct), HttpStatusCode.Forbidden);
    await InDatabase(async db =>
    {
      Assert.Equal(3, await db.TutorialRevisions.CountAsync(Ct));
      Assert.Equal(3, await db.RevisionMetadatas.CountAsync(Ct));
    });
    Assert.Equal(markdown, GzipText.Decompress((await Read<TutorialDto>(await Anonymous.GetAsync($"/api/tutorials/{id}", Ct))).Body));
    Assert.Equal("Saved work", (await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{edit.Id}", Ct))).Name);
    var recent = await Read<JsonElement[]>(await Anonymous.GetAsync("/api/revisions/recent", Ct));
    Assert.Contains(recent, r => r.GetProperty("entityType").GetString() == "Tutorial"
      && r.GetProperty("entityId").GetInt32() == id);
  }

  [Fact]
  public async Task Inline_notation_remains_in_private_drafts_and_exact_committed_history()
  {
    using var author = await Member();
    using var other = await Member("Other");
    using var moderator = await Member("Moderator", "Moderator");
    const string markdown = "\uFEFFIntro  text. \uD83C\uDFB8  \n\n```tab\nthumb-slap: enabled\n---\n\\tempo 120 \\ts 6 8\n. 3.3.8{txt \"O\"} 4.3 5.3 6.3 7.3 8.3\n```\n";
    var draft = await Read<TutorialRevisionSnapshotDto>(await author.PostAsJsonAsync(
      "/api/tutorials?draft=true", Content(body: markdown), Ct));
    await Status(await moderator.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct), HttpStatusCode.NotFound);
    await Status(await Anonymous.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct), HttpStatusCode.NotFound);
    await Status(await other.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}",
      Content(body: markdown, rowVersion: draft.RowVersion), Ct), HttpStatusCode.NotFound);
    var spaced = markdown.Replace("Intro  text.", "Intro   text.");
    var saved = await Read<TutorialRevisionSnapshotDto>(await author.PatchAsJsonAsync(
      $"/api/tutorials/revisions/{draft.Id}", Content(body: spaced, rowVersion: draft.RowVersion), Ct));
    Assert.Equal(spaced, GzipText.Decompress(saved.Body));
    var committed = await Read<TutorialRevisionSnapshotDto>(await author.PatchAsJsonAsync(
      $"/api/tutorials/revisions/{draft.Id}?submit=true", Content(body: spaced, rowVersion: saved.RowVersion), Ct));
    Assert.Equal(spaced, GzipText.Decompress((await Read<TutorialDto>(await Anonymous.GetAsync($"/api/tutorials/{committed.TutorialId}", Ct))).Body));
    await Status(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{committed.Id}",
      Content(body: "Cannot edit a committed snapshot", rowVersion: committed.RowVersion), Ct), HttpStatusCode.NotFound);
    var whitespaceOnly = spaced.Replace("Intro   text.", "Intro    text.");
    var updated = await PublishEdit(whitespaceOnly, committed.Id);
    Assert.Equal(whitespaceOnly, GzipText.Decompress(updated.Body));
    var withoutNotation = await PublishEdit("No notation in the latest version.", updated.Id);
    Assert.Equal(3, withoutNotation.Version);
    Assert.Equal(spaced, GzipText.Decompress((await Read<TutorialRevisionSnapshotDto>(
      await Anonymous.GetAsync($"/api/tutorials/revisions/{committed.Id}", Ct))).Body));
    Assert.Equal(whitespaceOnly, GzipText.Decompress((await Read<TutorialRevisionSnapshotDto>(
      await Anonymous.GetAsync($"/api/tutorials/revisions/{updated.Id}", Ct))).Body));
    Assert.Equal(withoutNotation.Body, (await Read<TutorialDto>(
      await Anonymous.GetAsync($"/api/tutorials/{committed.TutorialId}", Ct))).Body);

    async Task<TutorialRevisionSnapshotDto> PublishEdit(string body, int baseId)
      => await Read<TutorialRevisionSnapshotDto>(await author.PostAsJsonAsync(
        $"/api/tutorials/{committed.TutorialId}/revisions", Content(body: body, baseRevisionId: baseId), Ct));
  }

  [Fact]
  public async Task Tag_groups_organize_exact_assignments_and_AND_OR_date_filters()
  {
    using var author = await Member();
    using var admin = await Member("Administrator", "Admin");
    await Status(await author.PostAsJsonAsync("/api/tutorialtags", new { name = "Style" }, Ct), HttpStatusCode.Forbidden);
    var parent = await Tag("Style", group: true);
    var child = await Tag("Fingerstyle", parent.Id);
    var other = await Tag("Basics");
    var technique = await Tag("Technique", group: true);
    var title = new string('T', 200);
    var first = await Publish(author, Content(title, tags: [child.Id, other.Id]));
    var second = await Publish(author, Content("Chords", tags: [other.Id]));
    Assert.Equal(first.TutorialId, Assert.Single(await Read<TutorialDto[]>(
      await Anonymous.GetAsync($"/api/tutorials?name={title}", Ct))).Id);
    await Status(await admin.PutAsJsonAsync($"/api/tutorialtags/{parent.Id}",
      new { name = parent.Name, parentId = child.Id }, Ct), HttpStatusCode.BadRequest);
    await Status(await admin.PostAsJsonAsync("/api/tutorialtags", new { name = "fingerstyle" }, Ct), HttpStatusCode.Conflict);
    await Status(await admin.PutAsJsonAsync($"/api/tutorialtags/{child.Id}",
      new { name = "Picking", parentId = other.Id }, Ct), HttpStatusCode.BadRequest);
    var moved = await Read<TutorialTagDto>(await admin.PutAsJsonAsync($"/api/tutorialtags/{child.Id}",
      new { name = "Picking", parentId = technique.Id }, Ct));
    Assert.Equal(technique.Id, moved.ParentId);
    Assert.Equal("Picking", moved.Name);
    await Read<TutorialTagDto>(await admin.PutAsJsonAsync($"/api/tutorialtags/{child.Id}",
      new { name = "Picking", parentId = parent.Id }, Ct));
    await Status(await admin.DeleteAsync($"/api/tutorialtags/{parent.Id}", Ct), HttpStatusCode.Conflict);
    await Status(await admin.DeleteAsync($"/api/tutorialtags/{child.Id}", Ct), HttpStatusCode.Conflict);
    await Status(await author.PostAsJsonAsync("/api/tutorials", Content(tags: [parent.Id]), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true", Content(tags: [technique.Id]), Ct), HttpStatusCode.BadRequest);
    await Status(await admin.PutAsJsonAsync($"/api/tutorialtags/{child.Id}",
      new { name = child.Name, parentId = parent.Id, isGroupOnly = true }, Ct), HttpStatusCode.Conflict);
    await Status(await admin.PutAsJsonAsync($"/api/tutorialtags/{parent.Id}",
      new { name = parent.Name, isGroupOnly = false }, Ct), HttpStatusCode.Conflict);
    await Status(await Anonymous.GetAsync("/api/tutorials?filters=" + CompactFilters.Encode(
      new { @operator = "and", items = new[] { new { @operator = "or", items = new[] { new { field = "tagId", value = parent.Id } } } } }), Ct),
      HttpStatusCode.BadRequest);
    foreach (var choiceOperator in new string?[] { null, "and", "or" })
    {
      object condition = choiceOperator is null
        ? new { field = "tagId", value = child.Id }
        : new { field = "tagId", value = child.Id, choiceOperator };
      Assert.Equal(first.TutorialId, Assert.Single(await Filter("and", condition)).Id);
    }
    var and = await Filter("and", new { field = "tagId", value = child.Id }, new { field = "tagId", value = other.Id });
    Assert.Equal(first.TutorialId, Assert.Single(and).Id);
    var or = await Filter("or", new { field = "tagId", value = child.Id }, new { field = "tagId", value = other.Id });
    Assert.Equal(2, or.Length);
    Assert.Contains(or, t => t.Id == second.TutorialId);
    var empty = new { @operator = "or", items = Array.Empty<object>() };
    Assert.Equal(first.TutorialId, Assert.Single(await Filter("or", empty, new { field = "tagId", value = child.Id })).Id);
    Assert.Equal(first.TutorialId, Assert.Single(await Filter("or", new { field = "tagId", value = child.Id },
      new { @operator = "and", items = new[] { empty } })).Id);
    Assert.Equal(2, (await Filter("or", empty)).Length);
    var dated = await Filter("and", new { field = "tagId", value = child.Id },
      new { field = "createdAfter", value = DateTime.UtcNow.AddDays(-1).ToString("O") });
    Assert.Equal(first.TutorialId, Assert.Single(dated).Id);
    Assert.Empty(await Filter("and", new { field = "createdBefore", value = "2000-01-01T00:00:00Z" }));
    var disposable = await Tag("Temporary");
    await Status(await admin.DeleteAsync($"/api/tutorialtags/{disposable.Id}", Ct), HttpStatusCode.NoContent);
    Assert.DoesNotContain(await Read<TutorialTagDto[]>(await Anonymous.GetAsync("/api/tutorialtags", Ct)), t => t.Id == disposable.Id);

    async Task<TutorialTagDto> Tag(string name, int? parentId = null, bool group = false)
      => await Read<TutorialTagDto>(await admin.PostAsJsonAsync("/api/tutorialtags", new { name, parentId, isGroupOnly = group }, Ct), HttpStatusCode.Created);
    async Task<TutorialDto[]> Filter(string op, params object[] items)
      => await Read<TutorialDto[]>(await Anonymous.GetAsync("/api/tutorials?filters=" +
        CompactFilters.Encode(new { @operator = op, items }), Ct));
  }

  [Fact]
  public async Task Like_windows_rank_old_tutorials_and_excluded_votes_are_retained_without_counting()
  {
    using var author = await Member();
    using var voter = await Member("Voter");
    using var excluded = await Member("Excluded");
    var old = (await Publish(author, Content("Old tutorial"))).TutorialId!.Value;
    var recent = (await Publish(author, Content("Recent tutorial"))).TutorialId!.Value;
    await InDatabase(async db =>
    {
      (await db.Tutorials.SingleAsync(t => t.Id == old, Ct)).CreatedAt = DateTime.UtcNow.AddYears(-1);
      (await db.Users.SingleAsync(u => u.UserName == "Excluded", Ct)).CountVotes = false;
      await db.SaveChangesAsync(Ct);
    });
    foreach (var client in new[] { author, voter, excluded })
    {
      await Status(await client.PutAsync($"/api/tutorials/{old}/like", null, Ct), HttpStatusCode.NoContent);
      await Status(await client.PutAsync($"/api/tutorials/{old}/like", null, Ct), HttpStatusCode.NoContent);
    }
    await Status(await voter.PutAsync($"/api/tutorials/{recent}/like", null, Ct), HttpStatusCode.NoContent);
    await InDatabase(async db =>
    {
      Assert.Equal(3, await db.TutorialLikes.CountAsync(l => l.TutorialId == old, Ct));
      var authorId = (await db.Users.SingleAsync(u => u.UserName == "Author", Ct)).Id;
      (await db.TutorialLikes.SingleAsync(l => l.TutorialId == old && l.UserId == authorId, Ct)).CreatedAt = DateTime.UtcNow.AddDays(-3);
      await db.SaveChangesAsync(Ct);
    });
    Assert.Equal(old, (await Ranking("likes"))[0].Id);
    Assert.Equal(old, (await Ranking("likes7d"))[0].Id);
    Assert.Equal(recent, (await Ranking("likes24h"))[0].Id);
    var detail = await Read<TutorialDto>(await excluded.GetAsync($"/api/tutorials/{old}", Ct));
    Assert.Equal(2, detail.LikeCount);
    Assert.True(detail.IsLiked);
    await Status(await excluded.DeleteAsync($"/api/tutorials/{old}/like", Ct), HttpStatusCode.NoContent);
    await Status(await excluded.DeleteAsync($"/api/tutorials/{old}/like", Ct), HttpStatusCode.NoContent);
    var page = await Anonymous.GetAsync("/api/tutorials?sort=likes&pageSize=1", Ct);
    Assert.Equal(old, Assert.Single(await Read<TutorialDto[]>(page)).Id);
    using var pagination = JsonDocument.Parse(Assert.Single(page.Headers.GetValues("Pagination")));
    Assert.Equal(2, pagination.RootElement.GetProperty("totalItems").GetInt32());
    Assert.Equal(2, (await Read<TutorialDto>(await Anonymous.GetAsync($"/api/tutorials/{old}", Ct))).LikeCount);

    async Task<TutorialDto[]> Ranking(string sort)
      => await Read<TutorialDto[]>(await Anonymous.GetAsync($"/api/tutorials?sort={sort}", Ct));
  }

  [Fact]
  public async Task Invalid_media_is_rejected_before_publication_and_delete_retains_history()
  {
    using var author = await Member();
    using var admin = await Member("Admin", "Admin");
    await Status(await author.PostAsJsonAsync("/api/tutorials",
      Content(body: "![Diagram](http://images.example.test/diagram.png)"), Ct), HttpStatusCode.BadRequest);
    Assert.Empty(await Read<TutorialDto[]>(await Anonymous.GetAsync("/api/tutorials", Ct)));
    var revision = await Publish(author, Content(body: "![Diagram](https://images.example.test/diagram.png)\n\n```youtube\nhttps://youtu.be/abcdefghijk\nA demonstration\n```"));
    var id = revision.TutorialId!.Value;
    await Status(await author.DeleteAsync($"/api/tutorials/{id}", Ct), HttpStatusCode.Forbidden);
    await Status(await admin.DeleteAsync($"/api/tutorials/{id}", Ct), HttpStatusCode.NoContent);
    await Status(await Anonymous.GetAsync($"/api/tutorials/{id}", Ct), HttpStatusCode.NotFound);
    var historical = await Read<TutorialRevisionSnapshotDto>(await Anonymous.GetAsync($"/api/tutorials/revisions/{revision.Id}", Ct));
    Assert.Null(historical.TutorialId);
    Assert.Equal(revision.Body, historical.Body);
    Assert.Equal(revision.CreatedById, historical.CreatedById);
  }
}
