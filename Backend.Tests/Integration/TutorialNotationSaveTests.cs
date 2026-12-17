using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Backend.Common;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Services;
using Backend.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Backend.Tests.Integration;

public sealed class TutorialNotationSaveTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private const string MusicXml = """
    <?xml version="1.0" encoding="utf-8"?>
    <score-partwise version="4.0">
      <part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list>
      <part id="P1"><measure number="1"><attributes><divisions>1</divisions>
        <key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>
        <clef><sign>G</sign><line>2</line></clef></attributes>
        <direction><direction-type><words>Keep this direction O X</words></direction-type></direction>
        <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type>
          <lyric><text>Keep this lyric</text></lyric></note>
      </measure></part>
    </score-partwise>
    """;
  private static string Fence(Guid id) => $"```tab\nid: {id}\nwrist-thump: enabled\nthumb-slap: disabled\n```";
  private static object Input(string body, string name = "Atomic notation", uint? rowVersion = null, int[]? tags = null)
    => new { name, body, rowVersion, tagIds = tags ?? [], comment = "Explain notation" };
  private static MultipartFormDataContent Form(object input, params (Guid Id, string Source)[] scores)
  {
    var form = new MultipartFormDataContent();
    form.Add(new StringContent(JsonSerializer.Serialize(input)), "input");
    foreach (var (id, source) in scores)
      form.Add(new ByteArrayContent(Encoding.UTF8.GetBytes(source)), id.ToString(), "synthetic.musicxml");
    return form;
  }
  private async Task Counts(int scores, int references, int revisions)
    => await InDatabase(async db =>
    {
      Assert.Equal(scores, await db.NotationScores.CountAsync(Ct));
      Assert.Equal(references, await db.TutorialNotationReferences.CountAsync(Ct));
      Assert.Equal(revisions, await db.RevisionMetadatas.CountAsync(Ct));
    });

  [Fact]
  public async Task Multipart_draft_and_publication_keep_exact_markdown_and_authorized_immutable_references()
  {
    using var author = await Member();
    using var other = await Member("Other");
    var first = Guid.NewGuid();
    var second = Guid.NewGuid();
    var body = $"Intro  hard break.  \nNext.\n\n```text\n  code\t  \n```\n\n{Fence(first)}\n\n{Fence(second)}\n";
    using var form = Form(Input(body), (first, MusicXml), (second, MusicXml));
    var draft = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsync("/api/tutorials?draft=true", form, Ct));
    Assert.Equal(body, draft.Body);
    await Counts(2, 2, 1);
    await Status(await Anonymous.GetAsync($"/api/notationscores/{first}", Ct), HttpStatusCode.NotFound);
    await Status(await other.GetAsync($"/api/notationscores/{first}", Ct), HttpStatusCode.NotFound);
    var payload = await Read<JsonElement>(await author.GetAsync($"/api/notationscores/{first}", Ct));
    Assert.Contains("Keep this direction O X", payload.ToString());
    Assert.Contains("Keep this lyric", payload.ToString());
    await Status(await other.PostAsJsonAsync("/api/tutorials?draft=true", Input(Fence(first)), Ct),
      HttpStatusCode.BadRequest);
    using var overwrite = Form(Input(Fence(first)), (first, MusicXml));
    await Status(await author.PostAsync("/api/tutorials?draft=true", overwrite, Ct), HttpStatusCode.BadRequest);
    var committed = await Read<TutorialRevisionSnapshotDto>(await author.PatchAsJsonAsync(
      $"/api/tutorials/revisions/{draft.Id}?submit=true", Input(body, rowVersion: draft.RowVersion), Ct));
    Assert.Equal("Committed", committed.Status);
    Assert.Equal(body, committed.Body);
    Assert.Equal(body, (await Read<TutorialDto>(
      await Anonymous.GetAsync($"/api/tutorials/{committed.TutorialId}", Ct))).Body);
    await Status(await Anonymous.GetAsync($"/api/notationscores/{first}", Ct), HttpStatusCode.OK);
    var reused = await Read<TutorialRevisionSnapshotDto>(
      await other.PostAsJsonAsync("/api/tutorials", Input(Fence(first)), Ct));
    Assert.Equal("Committed", reused.Status);
    await Counts(2, 3, 2);
  }

  [Fact]
  public async Task Validation_and_database_constraint_failures_rollback_imported_scores_and_revision_metadata()
  {
    using var author = await Member();
    var id = Guid.NewGuid();
    using (var invalidTags = Form(Input(Fence(id), tags: [int.MaxValue]), (id, MusicXml)))
      await Status(await author.PostAsync("/api/tutorials?draft=true", invalidTags, Ct), HttpStatusCode.BadRequest);
    await Counts(0, 0, 0);
    using (var unused = Form(Input("No reference."), (id, MusicXml)))
      await Status(await author.PostAsync("/api/tutorials?draft=true", unused, Ct), HttpStatusCode.BadRequest);
    using (var invalidFile = Form(Input(Fence(id)), (id, "Not a score")))
      await Status(await author.PostAsync("/api/tutorials", invalidFile, Ct), HttpStatusCode.BadRequest);
    await Counts(0, 0, 0);
    await InDatabase(db => db.Database.ExecuteSqlRawAsync("""
      ALTER TABLE tutorial_revisions ADD CONSTRAINT synthetic_rejected_name CHECK (name <> 'Rejected by constraint')
      """, Ct));
    using (var rejected = Form(Input(Fence(id), "Rejected by constraint"), (id, MusicXml)))
      await Status(await author.PostAsync("/api/tutorials", rejected, Ct), HttpStatusCode.InternalServerError);
    await Counts(0, 0, 0);
    using var retry = Form(Input(Fence(id)), (id, MusicXml));
    var saved = await Read<TutorialRevisionSnapshotDto>(await author.PostAsync("/api/tutorials", retry, Ct));
    Assert.Equal("Committed", saved.Status);
    await Counts(1, 1, 1);
  }

  [Fact]
  public async Task Authentication_draft_ownership_stale_version_and_edit_permission_leave_no_new_scores()
  {
    using var author = await Member();
    using var other = await Member("Other");
    var draft = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials?draft=true", Input("Original body"), Ct));
    var id = Guid.NewGuid();
    using (var anonymous = Form(Input(Fence(id)), (id, MusicXml)))
      await Status(await Anonymous.PostAsync("/api/tutorials", anonymous, Ct), HttpStatusCode.Unauthorized);
    using (var stolen = Form(Input(Fence(id), rowVersion: draft.RowVersion), (id, MusicXml)))
      await Status(await other.PatchAsync($"/api/tutorials/revisions/{draft.Id}", stolen, Ct), HttpStatusCode.NotFound);
    using (var stale = Form(Input(Fence(id), rowVersion: draft.RowVersion + 1), (id, MusicXml)))
      await Status(await author.PatchAsync($"/api/tutorials/revisions/{draft.Id}", stale, Ct), HttpStatusCode.Conflict);
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(user => user.UserName == "Author", Ct);
      user.CanEdit = false;
      await db.SaveChangesAsync(Ct);
    });
    using (var forbidden = Form(Input(Fence(id), rowVersion: draft.RowVersion), (id, MusicXml)))
      await Status(await author.PatchAsync($"/api/tutorials/revisions/{draft.Id}", forbidden, Ct), HttpStatusCode.Forbidden);
    Assert.Equal("Original body", (await Read<TutorialRevisionSnapshotDto>(
      await author.GetAsync($"/api/tutorials/revisions/{draft.Id}", Ct))).Body);
    await Counts(0, 0, 1);
  }

  [Fact]
  public async Task Concurrent_draft_saves_commit_only_one_score_and_reference_set()
  {
    using var author = await Member();
    var draft = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials?draft=true", Input("Original body"), Ct));
    var first = Guid.NewGuid();
    var second = Guid.NewGuid();
    using var left = Form(Input(Fence(first), rowVersion: draft.RowVersion), (first, MusicXml));
    using var right = Form(Input(Fence(second), rowVersion: draft.RowVersion), (second, MusicXml));
    var responses = await Task.WhenAll(
      author.PatchAsync($"/api/tutorials/revisions/{draft.Id}", left, Ct),
      author.PatchAsync($"/api/tutorials/revisions/{draft.Id}", right, Ct));
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Conflict);
    var saved = await Read<TutorialRevisionSnapshotDto>(
      responses.Single(response => response.StatusCode == HttpStatusCode.OK));
    await InDatabase(async db =>
    {
      var score = await db.NotationScores.SingleAsync(Ct);
      Assert.Equal(Fence(score.Id), saved.Body);
      Assert.Equal(score.Id, (await db.TutorialNotationReferences.SingleAsync(Ct)).NotationScoreId);
    });
    await Counts(1, 1, 1);
  }

  [Fact]
  public async Task Publication_restrictions_rollback_files_prepared_inside_the_revision_transaction()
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
    var id = Guid.NewGuid();
    using var form = Form(new
    {
      name = "Locked edit",
      body = Fence(id),
      comment = "Explain edit",
      tagIds = Array.Empty<int>(),
      baseRevisionId = published.Id
    }, (id, MusicXml));
    await Status(await author.PostAsync($"/api/tutorials/{published.TutorialId}/revisions", form, Ct), HttpStatusCode.Forbidden);
    await Counts(0, 0, 1);
    Assert.Equal("Original body", (await Read<TutorialDto>(
      await Anonymous.GetAsync($"/api/tutorials/{published.TutorialId}", Ct))).Body);
  }

  [Fact]
  public async Task Cancellation_after_preparation_rolls_back_the_score_and_draft()
  {
    using var author = await Member();
    int userId = 0;
    await InDatabase(async db => userId = await db.Users.Select(user => user.Id).SingleAsync(Ct));
    using var scope = Factory.Services.CreateScope();
    var service = scope.ServiceProvider.GetRequiredService<IRevisionService>();
    var scores = scope.ServiceProvider.GetRequiredService<NotationScoreService>();
    var content = scope.ServiceProvider.GetRequiredService<IRevisionContent<Tutorial, TutorialRevision, TutorialCreateRevisionDto>>();
    var id = Guid.NewGuid();
    var input = new TutorialCreateRevisionDto { Name = "Canceled", Body = Fence(id), Comment = "Canceled save", SaveAsDraft = true };
    using var source = new MemoryStream(Encoding.UTF8.GetBytes(MusicXml));
    var file = new FormFile(source, 0, source.Length, id.ToString(), "synthetic.musicxml");
    using var canceled = new CancellationTokenSource();
    await Assert.ThrowsAnyAsync<OperationCanceledException>(() => service.SubmitAsync(
      content, null, input, new RevisionActor(userId, false),
      async () =>
      {
        var result = await scores.PrepareAsync(input.Body, [file], new RevisionActor(userId, false), Ct);
        Assert.Null(result);
        canceled.Cancel();
        return result;
      }, canceled.Token));
    await Counts(0, 0, 0);
  }

  [Fact]
  public async Task Valid_fences_do_not_consume_prose_limit_but_raw_and_prose_boundaries_still_apply()
  {
    using var author = await Member();
    var id = Guid.NewGuid();
    var body = new string('a', 99_998) + "\n\n" + Fence(id);
    using var valid = Form(Input(body), (id, MusicXml));
    var saved = await Read<TutorialRevisionSnapshotDto>(await author.PostAsync("/api/tutorials", valid, Ct));
    Assert.Equal(body, saved.Body);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true", Input("a" + body), Ct), HttpStatusCode.BadRequest);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(new string('a', 100_001)), Ct), HttpStatusCode.BadRequest);
    var padding = new string(' ', TutorialMarkdown.MaxBodyLength - body.Length);
    var rawBoundary = body.Replace("id:", padding + "id:", StringComparison.Ordinal);
    var boundary = await Read<TutorialRevisionSnapshotDto>(
      await author.PostAsJsonAsync("/api/tutorials?draft=true", Input(rawBoundary), Ct));
    Assert.Equal(120_000, boundary.Body.Length);
    await Status(await author.PostAsJsonAsync("/api/tutorials?draft=true",
      Input(rawBoundary.Replace("id:", " id:", StringComparison.Ordinal)), Ct), HttpStatusCode.BadRequest);
    await Counts(1, 2, 2);
  }
}
