using System.Text.Json;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Services.RevisionContent;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data.Seed;

public static class TutorialImport
{
  private const string SourceRevision = "0f6e801f1a64c9f089372c996a8f0558af06b853";
  private static readonly (string Name, string? Parent)[] DefaultTags =
  [
    ("Style", null),
    ("Fingerstyle", "Style"),
    ("Technique", null),
    ("Bluegrass", "Style"),
    ("Generic", "Style"),
    ("Electric", "Style"),
    ("Acoustic", "Style"),
    ("Audio Production", null),
    ("Basics", "Technique"),
    ("Percussion", "Technique"),
    ("Harmonics", "Technique"),
    ("Utility", "Technique"),
    ("Articulation", "Technique")
  ];

  public static async Task InitializeAsync(DataContext context)
  {
    var path = Path.Combine("Data", "Seed", "SeedData", "Tutorials.json");
    var entries = JsonSerializer.Deserialize<List<ImportEntry>>(await File.ReadAllTextAsync(path))
      ?? throw new InvalidOperationException("Tutorial import data is missing.");
    if (entries.Count != 31 || !entries.Select(entry => entry.SourceKey).Order(StringComparer.Ordinal)
      .SequenceEqual(Enumerable.Range(1, 31).Select(id => $"guitardex:techniques:{id}").Order(StringComparer.Ordinal)))
      throw new InvalidOperationException("Tutorial import must contain exactly the 31 published techniques.");

    var importedKeys = (await context.Set<TutorialImportRecord>().Select(record => record.SourceKey).ToListAsync())
      .ToHashSet(StringComparer.Ordinal);
    var missing = entries.Where(entry => !importedKeys.Contains(entry.SourceKey)).ToList();
    if (missing.Count == 0) return;

    var tags = (await context.TutorialTags.ToListAsync()).ToDictionary(tag => tag.Name, StringComparer.OrdinalIgnoreCase);
    foreach (var (name, parent) in DefaultTags)
    {
      if (tags.ContainsKey(name)) continue;
      var tag = new TutorialTag { Name = name, Parent = parent == null ? null : tags[parent], IsGroupOnly = name is "Style" or "Technique" };
      context.TutorialTags.Add(tag);
      tags.Add(name, tag);
    }
    await context.SaveChangesAsync();

    var content = new TutorialRevisionContent(context);
    foreach (var entry in missing)
    {
      var sourcePath = $"/robchendev/Guitardex/blob/{SourceRevision}/dynamic/techniques/";
      if (!Uri.TryCreate(entry.SourceUrl, UriKind.Absolute, out var source)
        || source.Scheme != Uri.UriSchemeHttps || source.Host != "github.com"
        || !source.AbsolutePath.StartsWith(sourcePath, StringComparison.Ordinal)
        || !source.AbsolutePath.EndsWith(".md", StringComparison.Ordinal)
        || !string.IsNullOrEmpty(source.Query) || !string.IsNullOrEmpty(source.Fragment)
        || entry.Tags.Any(name => !tags.ContainsKey(name)))
        throw new InvalidOperationException($"Tutorial import provenance or tags are invalid for {entry.SourceKey}.");

      var input = new TutorialCreateRevisionDto
      {
        Name = entry.Name,
        Body = entry.Body,
        TagIds = entry.Tags.Select(name => tags[name].Id).ToList(),
        Comment = $"Imported from My Guitardex: {entry.SourceUrl}"
      };
      if (await content.ValidateAsync(input, null) is { } validationError)
        throw new InvalidOperationException($"Tutorial import rejected {entry.SourceKey}: {validationError}");

      // Initial imports use the same authorless committed baseline as the other entity seeds.
      var metadata = new RevisionMetadata
      {
        Status = RevisionStatus.Committed,
        Version = 1,
        Comment = input.Comment,
        CreatedAt = DateTime.UtcNow
      };
      context.RevisionMetadatas.Add(metadata);
      await context.SaveChangesAsync();
      var snapshot = content.CreateSnapshot(metadata.Id, null, input);
      snapshot.RevisionMetadata = metadata;
      if (await content.ValidateCommitAsync(snapshot) is { } commitError)
        throw new InvalidOperationException($"Tutorial import rejected {entry.SourceKey}: {commitError}");
      var tutorial = content.CreateEntity(snapshot);
      tutorial.SourceKey = entry.SourceKey;
      tutorial.SourceUrl = entry.SourceUrl;
      tutorial.SourceRevision = SourceRevision;
      content.Link(snapshot, tutorial);
      context.Tutorials.Add(tutorial);
      context.TutorialRevisions.Add(snapshot);
      context.Set<TutorialImportRecord>().Add(new TutorialImportRecord
      {
        SourceKey = entry.SourceKey,
        Tutorial = tutorial
      });
      await context.SaveChangesAsync();
    }
  }

  private sealed record ImportEntry(string SourceKey, string SourceUrl, string Name, string Body, List<string> Tags);
}
