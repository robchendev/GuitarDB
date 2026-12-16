using Backend.Common;
using Backend.Data.Seed;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class TutorialImportTests
{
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
    Assert.Equal(31, tutorials.Count);
    Assert.Equal(31, await read.Set<TutorialImportRecord>().CountAsync());
    Assert.All(tutorials, tutorial =>
    {
      Assert.Null(TutorialMarkdown.Validate(tutorial.Body));
      Assert.Contains("```youtube\nhttps://www.youtube.com/watch?v=", tutorial.Body);
      Assert.Contains("tablature](https://raw.githubusercontent.com/robchendev/Guitardex/", tutorial.Body);
      Assert.DoesNotContain("Source: [My Guitardex]", tutorial.Body);
      Assert.Contains($"/blob/{tutorial.SourceRevision}/dynamic/techniques/", tutorial.SourceUrl!);
      Assert.InRange(tutorial.CreatedAt, started, DateTime.UtcNow);
      Assert.Contains(tutorial.Tags, tag => tag.Name == "Fingerstyle");
      Assert.Equal(2, tutorial.Tags.Count);
      var snapshot = Assert.Single(tutorial.Revisions);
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
    var harpHarmonic = Assert.Single(tutorials, tutorial => tutorial.SourceKey == "guitardex:techniques:9");
    Assert.EndsWith("This frees up your ring finger to be used on playing the normally picked notes.", harpHarmonic.Body);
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
    Assert.Null((await read.TutorialTags.SingleAsync(t => t.Name == "Percussive Techniques")).ParentId);
    Assert.Equal(13, await read.TutorialTags.CountAsync());
  }
}
