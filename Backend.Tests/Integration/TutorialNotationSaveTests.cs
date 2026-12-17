using System.Net;
using System.Net.Http.Json;
using Backend.Common;
using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class TutorialNotationSaveTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private static string Fence(string source = "0.6.4")
    => $"```tab\nwrist-thump: enabled\nthumb-slap: disabled\n---\n{source}\n```";
  private static object Input(string body, string name = "Inline notation", uint? rowVersion = null, int[]? tags = null)
    => new { name, body, rowVersion, tagIds = tags ?? [], comment = "Explain notation" };
  private async Task Counts(int revisions)
    => await InDatabase(async db =>
    {
      Assert.Equal(revisions, await db.TutorialRevisions.CountAsync(Ct));
      Assert.Equal(revisions, await db.RevisionMetadatas.CountAsync(Ct));
    });

  [Fact]
  public async Task Validation_and_database_constraint_failures_rollback_revision_metadata_and_can_be_retried()
  {
    using var author = await Member();
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(Fence(), tags: [int.MaxValue]), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PostAsJsonAsync("/api/tutorials",
      Input("```tab\nid: 11111111-1111-1111-1111-111111111111\n```"), Ct), HttpStatusCode.BadRequest);
    await Counts(0);
    await InDatabase(db => db.Database.ExecuteSqlRawAsync("""
      ALTER TABLE tutorial_revisions ADD CONSTRAINT synthetic_rejected_name CHECK (name <> 'Rejected by constraint')
      """, Ct));
    await Status(await author.PostAsJsonAsync("/api/tutorials", Input(Fence(), "Rejected by constraint"), Ct),
      HttpStatusCode.InternalServerError);
    await Counts(0);
    var saved = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials", Input(Fence()), Ct));
    Assert.Equal("Committed", saved.Status);
    Assert.Equal(Fence(), saved.Body);
    await Counts(1);
  }

  [Fact]
  public async Task Authentication_draft_ownership_stale_version_and_edit_permission_preserve_the_snapshot()
  {
    using var author = await Member();
    using var other = await Member("Other");
    var draft = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials?draft=true", Input("Original body"), Ct));
    await Status(await Anonymous.PostAsJsonAsync("/api/tutorials", Input(Fence()), Ct), HttpStatusCode.Unauthorized);
    await Status(await other.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}",
      Input(Fence(), rowVersion: draft.RowVersion), Ct), HttpStatusCode.NotFound);
    await Status(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}",
      Input(Fence(), rowVersion: draft.RowVersion + 1), Ct), HttpStatusCode.Conflict);
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(user => user.UserName == "Author", Ct);
      user.CanEdit = false;
      await db.SaveChangesAsync(Ct);
    });
    await Status(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}?submit=true",
      Input(Fence(), rowVersion: draft.RowVersion), Ct), HttpStatusCode.Forbidden);
    Assert.Equal("Original body", (await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct))).Body);
    await Counts(1);
  }

  [Fact]
  public async Task Invalid_notation_round_trips_as_a_draft_but_cannot_publish_until_repaired()
  {
    using var author = await Member();
    var legacy = "Before.\r\n\r\n```tab\r\nid: 11111111-1111-1111-1111-111111111111\r\n```\r\n\r\nAfter.";
    var draft = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials?draft=true", Input(legacy), Ct));
    Assert.Equal("Draft", draft.Status);
    Assert.Equal(legacy, (await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct))).Body);
    await Status(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}?submit=true",
      Input(legacy, rowVersion: draft.RowVersion), Ct), HttpStatusCode.BadRequest);

    var malformed = Fence(". 3.3.4 | \\unknown");
    draft = await Read<TutorialRevisionSnapshotDto>(
      await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}",
        Input(malformed, rowVersion: draft.RowVersion), Ct));
    await Status(await author.PostAsJsonAsync("/api/tutorials", Input(malformed), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}?submit=true",
      Input(malformed, rowVersion: draft.RowVersion), Ct), HttpStatusCode.BadRequest);
    var preserved = await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct));
    Assert.Equal("Draft", preserved.Status);
    Assert.Equal(malformed, preserved.Body);
    Assert.Equal(draft.RowVersion, preserved.RowVersion);
    await InDatabase(async db => Assert.Equal(0, await db.Tutorials.CountAsync(Ct)));

    var repaired = Fence("  . 3.3.4\r\n  4.3.4\r\n\r\n");
    var committed = await Read<TutorialRevisionSnapshotDto>(
      await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}?submit=true",
        Input(repaired, rowVersion: draft.RowVersion), Ct));
    Assert.Equal("Committed", committed.Status);
    Assert.Equal(repaired, committed.Body);
    Assert.Equal(repaired, (await Read<TutorialDto>(
      await Anonymous.GetAsync($"/api/tutorials/{committed.TutorialId}", Ct))).Body);
    await Counts(1);
  }

  [Fact]
  public async Task Concurrent_draft_saves_commit_only_one_exact_inline_source()
  {
    using var author = await Member();
    var draft = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials?draft=true", Input("Original body"), Ct));
    var left = Fence("0.6.4");
    var right = Fence("2.6.4");
    var responses = await Task.WhenAll(
      author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}", Input(left, rowVersion: draft.RowVersion), Ct),
      author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}", Input(right, rowVersion: draft.RowVersion), Ct));
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Conflict);
    var saved = await Read<TutorialRevisionSnapshotDto>(
      responses.Single(response => response.StatusCode == HttpStatusCode.OK));
    Assert.Contains(saved.Body, new[] { left, right });
    Assert.Equal(saved.Body, (await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct))).Body);
    await InDatabase(async db => Assert.Equal(saved.Body, (await db.TutorialRevisions.SingleAsync(Ct)).Body));
    await Counts(1);
  }

  [Fact]
  public async Task Publication_restrictions_preserve_live_content_and_revision_history()
  {
    using var author = await Member();
    var published = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials", Input("Original body"), Ct));
    await InDatabase(async db =>
    {
      var tutorial = await db.Tutorials.SingleAsync(Ct);
      tutorial.IsLocked = true;
      await db.SaveChangesAsync(Ct);
    });
    await Status(await author.PostAsJsonAsync($"/api/tutorials/{published.TutorialId}/revisions", new
    {
      name = "Locked edit",
      body = Fence(),
      comment = "Explain edit",
      tagIds = Array.Empty<int>(),
      baseRevisionId = published.Id
    }, Ct), HttpStatusCode.Forbidden);
    await Counts(1);
    Assert.Equal("Original body", (await Read<TutorialDto>(
      await Anonymous.GetAsync($"/api/tutorials/{published.TutorialId}", Ct))).Body);
  }

  [Fact]
  public async Task Valid_inline_fences_have_separate_source_prose_and_raw_utf16_budgets()
  {
    using var author = await Member();
    var body = new string('a', 99_998) + "\n\n" + Fence();
    var saved = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials", Input(body), Ct));
    Assert.Equal(body, saved.Body);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true", Input("a" + body), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(new string('a', 100_001)), Ct), HttpStatusCode.BadRequest);
    var rawBoundary = body.Replace("0.6.4", new string(' ', TutorialMarkdown.MaxBodyLength - body.Length) + "0.6.4",
      StringComparison.Ordinal);
    var boundary = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials?draft=true", Input(rawBoundary), Ct));
    Assert.Equal(120_000, boundary.Body.Length);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(rawBoundary.Replace("0.6.4", " 0.6.4", StringComparison.Ordinal)), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(Fence(new string('a', TutorialMarkdown.MaxNotationLength + 1))), Ct), HttpStatusCode.BadRequest);
    var aggregate = string.Join("\n", Enumerable.Repeat(Fence(new string('a', 25_001)), 4));
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true", Input(aggregate), Ct), HttpStatusCode.BadRequest);
    await Counts(2);
  }
}
