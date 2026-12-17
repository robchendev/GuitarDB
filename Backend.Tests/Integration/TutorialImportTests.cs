using System.IO.Compression;
using System.Text.Json;
using Backend.Common;
using Backend.Data.Seed;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class TutorialImportTests
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;

  [Fact]
  public async Task Published_techniques_import_as_valid_committed_snapshots_with_media()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    var started = DateTime.UtcNow;
    await using (var context = database.CreateContext())
    {
      await using var transaction = await context.Database.BeginTransactionAsync();
      await TutorialImport.InitializeAsync(context);
      await transaction.CommitAsync();
    }

    await using var read = database.CreateContext();
    var tutorials = await read.Tutorials.Include(t => t.Tags).Include(t => t.Revisions)
      .ThenInclude(r => r.RevisionMetadata).AsSplitQuery().ToListAsync();
    var references = await read.Set<TutorialNotationReference>().ToListAsync(Ct);
    var scores = await read.NotationScores.ToDictionaryAsync(s => s.Id, Ct);
    Assert.Equal(31, tutorials.Count);
    Assert.Equal(31, await read.Set<TutorialImportRecord>().CountAsync());
    Assert.Equal(31, scores.Count);
    Assert.Equal(31, references.Count);
    using var source = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine("Data", "Seed", "SeedData", "Tutorials.json"), Ct));
    var bodies = source.RootElement.EnumerateArray().ToDictionary(
      entry => entry.GetProperty("SourceKey").GetString()!, entry => entry.GetProperty("Body").GetString()!);
    Assert.All(tutorials, tutorial =>
    {
      Assert.Null(TutorialMarkdown.Validate(tutorial.Body));
      Assert.Contains("```youtube\nhttps://www.youtube.com/watch?v=", tutorial.Body);
      var scoreId = Assert.Single(TutorialMarkdown.NotationIds(tutorial.Body));
      Assert.Contains("```tab\nid: ", tutorial.Body);
      Assert.DoesNotContain("tablature](https://raw.githubusercontent.com/robchendev/Guitardex/", tutorial.Body);
      var original = bodies[tutorial.SourceKey!];
      var imageStart = original.IndexOf("![", StringComparison.Ordinal);
      var imageEnd = original.IndexOf(')', imageStart) + 1;
      var fenceStart = tutorial.Body.IndexOf("```tab\n", StringComparison.Ordinal);
      var fenceEnd = tutorial.Body.IndexOf("```", fenceStart + 7, StringComparison.Ordinal) + 3;
      Assert.Equal(original.Remove(imageStart, imageEnd - imageStart), tutorial.Body.Remove(fenceStart, fenceEnd - fenceStart));
      Assert.DoesNotContain("Source: [My Guitardex]", tutorial.Body);
      Assert.Contains($"/blob/{tutorial.SourceRevision}/dynamic/techniques/", tutorial.SourceUrl!);
      Assert.InRange(tutorial.CreatedAt, started, DateTime.UtcNow);
      Assert.Contains(tutorial.Tags, tag => tag.Name == "Fingerstyle");
      Assert.Equal(2, tutorial.Tags.Count);
      var snapshot = Assert.Single(tutorial.Revisions);
      Assert.Equal(scoreId, Assert.Single(references, reference => reference.TutorialRevisionId == snapshot.Id).NotationScoreId);
      Assert.True(scores.ContainsKey(scoreId));
      Assert.Equal(tutorial.Name, snapshot.Name);
      Assert.Equal(tutorial.Body, snapshot.Body);
      Assert.Equal(RevisionStatus.Committed, snapshot.RevisionMetadata.Status);
      Assert.Equal(1, snapshot.RevisionMetadata.Version);
      Assert.Null(snapshot.RevisionMetadata.CreatedById);
      Assert.Equal("Initial revision", snapshot.RevisionMetadata.Comment);
    });
    var thumbSlap = Assert.Single(tutorials, tutorial => tutorial.SourceKey == "guitardex:techniques:1");
    Assert.Equal("Thumb Slap", thumbSlap.Name);
    Assert.Contains("https://www.youtube.com/watch?v=uLGajwU3eEU", thumbSlap.Body);
    Assert.Contains(thumbSlap.Tags, tag => tag.Name == "Percussion");
    var strum = Assert.Single(tutorials, tutorial => tutorial.SourceKey == "guitardex:techniques:13");
    Assert.Contains("[nail attack](https://guitardex.com/t/12)", strum.Body);
    Assert.Contains("fret wire (the metal strips on your fretboard)", thumbSlap.Body);
    var leftHandSlap = Assert.Single(tutorials, tutorial => tutorial.SourceKey == "guitardex:techniques:24");
    Assert.Contains("thumb-slap: enabled", leftHandSlap.Body);
    var harpHarmonic = Assert.Single(tutorials, tutorial => tutorial.SourceKey == "guitardex:techniques:9");
    Assert.EndsWith("This frees up your ring finger to be used on playing the normally picked notes.", harpHarmonic.Body);
    var technique = await read.TutorialTags.Include(tag => tag.Parent).SingleAsync(tag => tag.Name == "Technique");
    Assert.Null(technique.ParentId);
    Assert.True(technique.IsGroupOnly);
    Assert.True((await read.TutorialTags.SingleAsync(tag => tag.Name == "Style")).IsGroupOnly);
    var percussion = await read.TutorialTags.Include(tag => tag.Parent).SingleAsync(tag => tag.Name == "Percussion");
    Assert.Equal(technique.Id, percussion.ParentId);
    var textEntries = 0;
    var oMarkings = 0;
    var barCount = 0;
    var noteCount = 0;
    foreach (var score in scores.Values)
    {
      Assert.Null(score.CreatedById);
      using var gzip = new GZipStream(new MemoryStream(score.CompressedData), CompressionMode.Decompress);
      using var json = JsonDocument.Parse(gzip);
      var notation = json.RootElement;
      Assert.Equal(1, notation.GetProperty("version").GetInt32());
      Assert.Equal("alphatab-1.9.0", notation.GetProperty("engine").GetString());
      var model = notation.GetProperty("score");
      barCount += model.GetProperty("masterbars").GetArrayLength();
      Assert.All(model.GetProperty("masterbars").EnumerateArray(), master => Assert.False(master.TryGetProperty("section", out _)));
      foreach (var header in new[] { "title", "subtitle", "artist", "copyright", "instructions", "notices" })
        Assert.True(!model.TryGetProperty(header, out var value) || string.IsNullOrEmpty(value.GetString()));
      foreach (var track in model.GetProperty("tracks").EnumerateArray())
        foreach (var staff in track.GetProperty("staves").EnumerateArray())
          foreach (var bar in staff.GetProperty("bars").EnumerateArray())
            foreach (var voice in bar.GetProperty("voices").EnumerateArray())
              foreach (var beat in voice.GetProperty("beats").EnumerateArray())
              {
                noteCount += beat.GetProperty("notes").GetArrayLength();
                if (beat.TryGetProperty("text", out var text) && !string.IsNullOrEmpty(text.GetString()))
                {
                  textEntries++;
                  if (text.GetString() == "O") oMarkings++;
                }
              }
    }
    Assert.Equal(49, barCount);
    Assert.Equal(340, noteCount);
    Assert.Equal(46, textEntries);
    Assert.Equal(17, oMarkings);
  }

  [Fact]
  public async Task Reimport_preserves_edits_tag_organization_and_deleted_import_tombstones()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext())
    {
      await TutorialImport.InitializeAsync(context);
      var edited = await context.Tutorials.SingleAsync(t => t.SourceKey == "guitardex:techniques:1");
      edited.Name = "Community-edited thumb slap";
      edited.Body = "Community-edited content.";
      context.Tutorials.Remove(await context.Tutorials.SingleAsync(t => t.SourceKey == "guitardex:techniques:2"));
      var tag = await context.TutorialTags.SingleAsync(t => t.Name == "Percussion");
      tag.Name = "Percussive Techniques";
      tag.ParentId = null;
      await context.SaveChangesAsync();
    }
    await using (var rerun = database.CreateContext())
      await TutorialImport.InitializeAsync(rerun);

    await using var read = database.CreateContext();
    Assert.Equal(30, await read.Tutorials.CountAsync());
    var preserved = await read.Tutorials.SingleAsync(t => t.SourceKey == "guitardex:techniques:1");
    Assert.Equal("Community-edited thumb slap", preserved.Name);
    Assert.Equal("Community-edited content.", preserved.Body);
    var tombstone = await read.Set<TutorialImportRecord>().SingleAsync(record => record.SourceKey == "guitardex:techniques:2");
    Assert.Null(tombstone.TutorialId);
    Assert.Equal(31, await read.TutorialRevisions.CountAsync());
    Assert.Equal(31, await read.NotationScores.CountAsync(Ct));
    Assert.Equal(31, await read.Set<TutorialNotationReference>().CountAsync(Ct));
    Assert.Null((await read.TutorialTags.SingleAsync(t => t.Name == "Percussive Techniques")).ParentId);
    Assert.Equal(13, await read.TutorialTags.CountAsync());
  }

  [Fact]
  public async Task Existing_image_imports_are_not_revised_or_given_new_scores()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    const string body = "Existing edited lesson.\n\n![Existing tablature](https://example.com/notation.png)";
    await using (var context = database.CreateContext())
    {
      var tutorial = new Tutorial { Name = "Existing lesson", Body = body, SourceKey = "guitardex:techniques:1" };
      context.Tutorials.Add(tutorial);
      context.Set<TutorialImportRecord>().AddRange(Enumerable.Range(1, 31).Select(id =>
        new TutorialImportRecord { SourceKey = $"guitardex:techniques:{id}", Tutorial = id == 1 ? tutorial : null }));
      await context.SaveChangesAsync(Ct);
      await TutorialImport.InitializeAsync(context);
    }
    await using var read = database.CreateContext();
    Assert.Equal(body, (await read.Tutorials.SingleAsync(Ct)).Body);
    Assert.Empty(await read.NotationScores.ToListAsync(Ct));
    Assert.Empty(await read.Set<TutorialNotationReference>().ToListAsync(Ct));
    Assert.Empty(await read.TutorialRevisions.ToListAsync(Ct));
  }

  [Fact]
  public async Task Failed_initial_score_reference_rolls_back_the_whole_import_and_can_be_retried()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext())
    {
      await context.Database.ExecuteSqlRawAsync(
        "ALTER TABLE tutorial_notation_references ADD CONSTRAINT seed_reference_failure CHECK (false)", Ct);
      await Assert.ThrowsAsync<DbUpdateException>(() => TutorialImport.InitializeAsync(context));
    }
    await using (var context = database.CreateContext())
    {
      Assert.Equal(0, await context.NotationScores.CountAsync(Ct));
      Assert.Equal(0, await context.Tutorials.CountAsync(Ct));
      Assert.Equal(0, await context.TutorialRevisions.CountAsync(Ct));
      Assert.Equal(0, await context.RevisionMetadatas.CountAsync(Ct));
      Assert.Equal(0, await context.Set<TutorialImportRecord>().CountAsync(Ct));
      await context.Database.ExecuteSqlRawAsync(
        "ALTER TABLE tutorial_notation_references DROP CONSTRAINT seed_reference_failure", Ct);
      await TutorialImport.InitializeAsync(context);
      Assert.Equal(31, await context.Tutorials.CountAsync(Ct));
      Assert.Equal(31, await context.NotationScores.CountAsync(Ct));
      Assert.Equal(31, await context.Set<TutorialNotationReference>().CountAsync(Ct));
    }
  }
}
