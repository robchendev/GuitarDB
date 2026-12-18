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
    => $"```tab\nwrist-thump: enabled\nthumb-slap: disabled\nstretch-force: 0.75\n---\n{source}\n```";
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
    Assert.Equal(Fence(), GzipText.Decompress(saved.Body));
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
    Assert.Equal("Original body", GzipText.Decompress((await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct))).Body));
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
    Assert.Equal(legacy, GzipText.Decompress((await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct))).Body));
    await Status(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}?submit=true",
      Input(legacy, rowVersion: draft.RowVersion), Ct), HttpStatusCode.BadRequest);

    var malformed = Fence("\\ro 0.6.1 | \\rc 100000000 0.6.1");
    draft = await Read<TutorialRevisionSnapshotDto>(
      await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}",
        Input(malformed, rowVersion: draft.RowVersion), Ct));
    await Status(await author.PostAsJsonAsync("/api/tutorials", Input(malformed), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}?submit=true",
      Input(malformed, rowVersion: draft.RowVersion), Ct), HttpStatusCode.BadRequest);
    var preserved = await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct));
    Assert.Equal("Draft", preserved.Status);
    Assert.Equal(malformed, GzipText.Decompress(preserved.Body));
    Assert.Equal(draft.RowVersion, preserved.RowVersion);
    await InDatabase(async db => Assert.Equal(0, await db.Tutorials.CountAsync(Ct)));

    var repaired = Fence("  . 3.3.4\r\n  4.3.4\r\n\r\n");
    var committed = await Read<TutorialRevisionSnapshotDto>(
      await author.PatchAsJsonAsync($"/api/tutorials/revisions/{draft.Id}?submit=true",
        Input(repaired, rowVersion: draft.RowVersion), Ct));
    Assert.Equal("Committed", committed.Status);
    Assert.Equal(repaired, GzipText.Decompress(committed.Body));
    Assert.Equal(repaired, GzipText.Decompress((await Read<TutorialDto>(
      await Anonymous.GetAsync($"/api/tutorials/{committed.TutorialId}", Ct))).Body));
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
    Assert.Contains(GzipText.Decompress(saved.Body), new[] { left, right });
    Assert.Equal(saved.Body, (await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct))).Body);
    await InDatabase(async db => Assert.Equal(saved.Body, (await db.TutorialRevisions.SingleAsync(Ct)).Body));
    await Counts(1);
  }

  [Fact]
  public async Task Valid_inline_fences_have_separate_source_prose_and_raw_utf16_budgets()
  {
    using var author = await Member();
    var notation = string.Join("\n", Enumerable.Repeat(Fence("0.6.4".PadRight(2_500)), 4));
    var body = new string('a', 99_995) + "\n\n" + notation;
    var saved = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials", Input(body), Ct));
    Assert.Equal(body, GzipText.Decompress(saved.Body));
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true", Input("a" + body), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(new string('a', 100_001)), Ct), HttpStatusCode.BadRequest);
    var header = body.IndexOf("wrist-thump:", StringComparison.Ordinal) + "wrist-thump:".Length;
    var rawBoundary = body.Insert(header, new string(' ', TutorialMarkdown.MaxBodyLength - body.Length));
    var boundary = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials?draft=true", Input(rawBoundary), Ct));
    Assert.Equal(120_000, GzipText.Decompress(boundary.Body).Length);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(rawBoundary.Insert(header, " ")), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(Fence(new string('a', TutorialMarkdown.MaxNotationLength + 1))), Ct), HttpStatusCode.BadRequest);
    var aggregate = notation.Insert(notation.IndexOf("0.6.4", StringComparison.Ordinal), " ");
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true", Input(aggregate), Ct), HttpStatusCode.BadRequest);
    await Counts(2);
  }
}
