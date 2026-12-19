using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using AlphaTab;
using AlphaTab.Importer;
using Backend.Common;
using Backend.Data.Seed;
using Backend.DTOs;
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
      await context.Database.ExecuteSqlRawAsync("ALTER SEQUENCE tutorials_id_seq INCREMENT BY 3", Ct);
      await using var transaction = await context.Database.BeginTransactionAsync();
      await TutorialImport.InitializeAsync(context);
      await transaction.CommitAsync();
    }

    await using var read = database.CreateContext();
    var tutorials = await read.Tutorials.Include(t => t.Tags).Include(t => t.Revisions)
      .ThenInclude(r => r.RevisionMetadata).AsSplitQuery().ToListAsync();
    Assert.Equal(31, tutorials.Count);
    Assert.Equal(31, await read.Set<TutorialImportRecord>().CountAsync());
    using var source = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine("Data", "Seed", "SeedData", "Tutorials.json"), Ct));
    var bodies = source.RootElement.EnumerateArray().ToDictionary(
      entry => entry.GetProperty("SourceKey").GetString()!, entry => entry.GetProperty("Body").GetString()!);
    Assert.All(tutorials, tutorial =>
    {
      var body = GzipText.Decompress(tutorial.Body);
      Assert.Null(TutorialMarkdown.Validate(body));
      Assert.Contains("```youtube\nhttps://www.youtube.com/watch?v=", body);
      Assert.Contains("```tab\nwrist-thump: ", body);
      Assert.Contains("\nstretch-force: 0.75\n---\n", body);
      Assert.DoesNotContain("tablature](https://raw.githubusercontent.com/robchendev/Guitardex/", body);
      var original = bodies[tutorial.SourceKey!];
      original = Regex.Replace(original, @"/tutorials/(\d+)(?=[)#?])", match =>
        $"/tutorials/{tutorials.Single(target => target.SourceKey == $"guitardex:techniques:{match.Groups[1].Value}").Id}");
      var imageStart = original.IndexOf("![", StringComparison.Ordinal);
      var imageEnd = original.IndexOf(')', imageStart) + 1;
      var fenceStart = body.IndexOf("```tab\n", StringComparison.Ordinal);
      var fenceEnd = body.IndexOf("```", fenceStart + 7, StringComparison.Ordinal) + 3;
      Assert.Equal(original.Remove(imageStart, imageEnd - imageStart), body.Remove(fenceStart, fenceEnd - fenceStart));
      Assert.DoesNotContain("Source: [My Guitardex]", body);
      Assert.Contains($"/blob/{tutorial.SourceRevision}/dynamic/techniques/", tutorial.SourceUrl!);
      Assert.InRange(tutorial.CreatedAt, started, DateTime.UtcNow);
      Assert.Contains(tutorial.Tags, tag => tag.Name == (tutorial.Name is "Natural Harmonic" or "Tap Harmonic" ? "Generic" : "Fingerstyle"));
      Assert.Equal(2, tutorial.Tags.Count);
      var snapshot = Assert.Single(tutorial.Revisions);
      var number = int.Parse(tutorial.SourceKey!.Split(':')[^1], System.Globalization.CultureInfo.InvariantCulture);
      var sourceText = File.ReadAllText(Path.Combine("Data", "Seed", "SeedData", "TutorialNotation", $"{number:D2}.alphatex"));
      var snapshotBody = GzipText.Decompress(snapshot.Body);
      Assert.Contains("---\n" + sourceText.TrimEnd('\r', '\n') + "\n```", snapshotBody);
      var importer = new AlphaTexImporter();
      importer.InitFromString(sourceText, new Settings());
      var score = importer.ReadScore();
      Assert.Equal(60, score.MasterBars[0].TempoAutomations.Last(tempo => tempo.RatioPosition == 0).Value);
      var beats = score.Tracks.SelectMany(track => track.Staves).SelectMany(staff => staff.Bars)
        .SelectMany(bar => bar.Voices).Where(voice => !voice.IsEmpty || voice.Bar.IsEmpty && voice.Index == 0)
        .SelectMany(voice => voice.Beats).ToArray();
      var wristThump = beats.Any(beat => beat.Text?.Trim() == "O") ? "enabled" : "disabled";
      var thumbSlapSound = beats.Any(beat => beat.Notes.Any(note => note.IsDead && !note.IsGhost && !note.IsPercussion))
        ? "enabled" : "disabled";
      Assert.Contains($"wrist-thump: {wristThump}\n", snapshotBody);
      Assert.Contains($"thumb-slap: {thumbSlapSound}\n", snapshotBody);
      Assert.Equal(tutorial.Name, snapshot.Name);
      Assert.Equal(tutorial.Body, snapshot.Body);
      Assert.Equal(RevisionStatus.Committed, snapshot.RevisionMetadata.Status);
      Assert.Equal(1, snapshot.RevisionMetadata.Version);
      Assert.Null(snapshot.RevisionMetadata.CreatedById);
      Assert.Equal("Initial revision", snapshot.RevisionMetadata.Comment);
    });
    var thumbSlap = Assert.Single(tutorials, tutorial => tutorial.SourceKey == "guitardex:techniques:1");
    Assert.Equal("Thumb Slap", thumbSlap.Name);
    Assert.Contains("https://www.youtube.com/watch?v=uLGajwU3eEU", GzipText.Decompress(thumbSlap.Body));
    Assert.Contains(thumbSlap.Tags, tag => tag.Name == "Percussion");
    await using var factory = new ApiFactory(database.ConnectionString);
    using var client = factory.CreateClient();
    foreach (var (sourceNumber, targetNumber, targetName) in new[]
    {
      (2, 3, "Thumb Slap Pluck"),
      (13, 12, "Nail Attack"),
      (23, 16, "Strum")
    })
    {
      var sourceTutorial = Assert.Single(tutorials, tutorial => tutorial.SourceKey == $"guitardex:techniques:{sourceNumber}");
      var target = Assert.Single(tutorials, tutorial => tutorial.SourceKey == $"guitardex:techniques:{targetNumber}");
      Assert.Equal(targetName, target.Name);
      Assert.NotEqual(targetNumber, target.Id);
      Assert.Contains($"](/tutorials/{target.Id})", GzipText.Decompress(sourceTutorial.Body));
      var detail = await client.GetFromJsonAsync<TutorialDto>($"/api/tutorials/{sourceTutorial.Id}", Ct);
      var snapshot = await client.GetFromJsonAsync<TutorialRevisionSnapshotDto>(
        $"/api/tutorials/revisions/{Assert.Single(sourceTutorial.Revisions).Id}", Ct);
      var destination = await client.GetFromJsonAsync<TutorialDto>($"/api/tutorials/{target.Id}", Ct);
      Assert.NotNull(detail);
      Assert.NotNull(snapshot);
      Assert.NotNull(destination);
      Assert.Equal(targetName, destination.Name);
      Assert.Equal(sourceTutorial.Body, detail.Body);
      Assert.Equal(detail.Body, snapshot.Body);
    }
    Assert.Contains("fret wire | the metal strips on your fretboard", GzipText.Decompress(thumbSlap.Body));
    var leftHandSlap = Assert.Single(tutorials, tutorial => tutorial.SourceKey == "guitardex:techniques:24");
    Assert.Contains("thumb-slap: enabled", GzipText.Decompress(leftHandSlap.Body));
    var harpHarmonic = Assert.Single(tutorials, tutorial => tutorial.SourceKey == "guitardex:techniques:9");
    Assert.EndsWith("This frees up your ring finger to be used on playing the normally picked notes.", GzipText.Decompress(harpHarmonic.Body));
    var technique = await read.TutorialTags.Include(tag => tag.Parent).SingleAsync(tag => tag.Name == "Technique");
    Assert.Null(technique.ParentId);
    Assert.True(technique.IsGroupOnly);
    Assert.True((await read.TutorialTags.SingleAsync(tag => tag.Name == "Style")).IsGroupOnly);
    var percussion = await read.TutorialTags.Include(tag => tag.Parent).SingleAsync(tag => tag.Name == "Percussion");
    Assert.Equal(technique.Id, percussion.ParentId);
  }

  [Fact]
  public async Task Reimport_preserves_edits_tag_organization_and_deleted_import_tombstones()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext())
    {
      await context.Database.ExecuteSqlRawAsync("ALTER SEQUENCE tutorials_id_seq INCREMENT BY 3", Ct);
      await TutorialImport.InitializeAsync(context);
      var edited = await context.Tutorials.SingleAsync(t => t.SourceKey == "guitardex:techniques:1");
      edited.Name = "Community-edited thumb slap";
      edited.Body = GzipText.Compress("Community-edited content.");
      context.Tutorials.Remove(await context.Tutorials.SingleAsync(t => t.SourceKey == "guitardex:techniques:31"));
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
    Assert.Equal("Community-edited content.", GzipText.Decompress(preserved.Body));
    var tombstone = await read.Set<TutorialImportRecord>().SingleAsync(record => record.SourceKey == "guitardex:techniques:31");
    Assert.Null(tombstone.TutorialId);
    Assert.Equal(31, await read.TutorialRevisions.CountAsync());
    Assert.Null((await read.TutorialTags.SingleAsync(t => t.Name == "Percussive Techniques")).ParentId);
    Assert.Equal(13, await read.TutorialTags.CountAsync());

    await using (var context = database.CreateContext())
    {
      foreach (var number in new[] { 13, 23 })
      {
        var sourceKey = $"guitardex:techniques:{number}";
        context.Tutorials.Remove(await context.Tutorials.SingleAsync(t => t.SourceKey == sourceKey, Ct));
        context.TutorialImportRecords.Remove(await context.TutorialImportRecords.SingleAsync(record => record.SourceKey == sourceKey, Ct));
      }
      await context.SaveChangesAsync(Ct);
    }
    await using (var rerun = database.CreateContext())
      await TutorialImport.InitializeAsync(rerun);
    Assert.Equal(30, await read.Tutorials.CountAsync(Ct));
    Assert.Equal(33, await read.TutorialRevisions.CountAsync(Ct));
    foreach (var (sourceNumber, targetNumber) in new[] { (13, 12), (23, 16) })
    {
      var sourceTutorial = await read.Tutorials.Include(tutorial => tutorial.Revisions)
        .SingleAsync(tutorial => tutorial.SourceKey == $"guitardex:techniques:{sourceNumber}", Ct);
      var target = await read.Tutorials.SingleAsync(tutorial => tutorial.SourceKey == $"guitardex:techniques:{targetNumber}", Ct);
      Assert.Contains($"](/tutorials/{target.Id})", GzipText.Decompress(sourceTutorial.Body));
      Assert.Equal(sourceTutorial.Body, Assert.Single(sourceTutorial.Revisions).Body);
    }
  }

  [Fact]
  public async Task Failed_initial_snapshot_rolls_back_the_import_and_can_be_retried()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext())
    {
      await context.Database.ExecuteSqlRawAsync(
        "ALTER TABLE tutorial_revisions ADD CONSTRAINT seed_snapshot_failure CHECK (false)", Ct);
      await Assert.ThrowsAsync<DbUpdateException>(() => TutorialImport.InitializeAsync(context));
    }
    await using (var context = database.CreateContext())
    {
      Assert.Equal(0, await context.Tutorials.CountAsync(Ct));
      Assert.Equal(0, await context.TutorialRevisions.CountAsync(Ct));
      Assert.Equal(0, await context.RevisionMetadatas.CountAsync(Ct));
      Assert.Equal(0, await context.Set<TutorialImportRecord>().CountAsync(Ct));
      await context.Database.ExecuteSqlRawAsync(
        "ALTER TABLE tutorial_revisions DROP CONSTRAINT seed_snapshot_failure", Ct);
      await TutorialImport.InitializeAsync(context);
      Assert.Equal(31, await context.Tutorials.CountAsync(Ct));
      Assert.Equal(31, await context.TutorialRevisions.CountAsync(Ct));
    }
  }
}
