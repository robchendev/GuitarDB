using System.Data;
using System.Globalization;
using System.Text.Json;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Services.RevisionContent;
using Markdig;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data.Seed;

public static class TutorialImport
{
  private const string SourceRevision = "0f6e801f1a64c9f089372c996a8f0558af06b853";
  private static readonly MarkdownPipeline Pipeline = new MarkdownPipelineBuilder().UsePreciseSourceLocation().Build();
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

    await using var transaction = context.Database.CurrentTransaction == null
      ? await context.Database.BeginTransactionAsync(IsolationLevel.Serializable) : null;
    var tags = (await context.TutorialTags.ToListAsync()).ToDictionary(tag => tag.Name, StringComparer.OrdinalIgnoreCase);
    foreach (var (name, parent) in DefaultTags)
    {
      if (tags.ContainsKey(name)) continue;
      var tag = new TutorialTag { Name = name, Parent = parent == null ? null : tags[parent], IsGroupOnly = name is "Style" or "Technique" };
      context.TutorialTags.Add(tag);
      tags.Add(name, tag);
    }
    var imports = new List<(ImportEntry Entry, string Body)>();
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

      var number = int.Parse(entry.SourceKey[(entry.SourceKey.LastIndexOf(':') + 1)..], CultureInfo.InvariantCulture);
      var sourceText = await File.ReadAllTextAsync(
        Path.Combine("Data", "Seed", "SeedData", "TutorialNotation", $"{number:D2}.alphatex"));
      imports.Add((entry, WithNotation(entry, number, sourceText)));
    }
    await context.SaveChangesAsync();

    var content = new TutorialRevisionContent(context);
    var created = new List<(Tutorial Tutorial, TutorialRevision Snapshot, TutorialCreateRevisionDto Input)>();
    foreach (var (entry, body) in imports)
    {
      var input = new TutorialCreateRevisionDto
      {
        Name = entry.Name,
        Body = body,
        TagIds = entry.Tags.Select(name => tags[name].Id).ToList(),
        Comment = "Initial revision"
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
      created.Add((tutorial, snapshot, input));
    }

    // Forward links need the IDs generated for every new tutorial.
    var tutorialIds = await context.TutorialImportRecords.ToDictionaryAsync(record => record.SourceKey, record => record.TutorialId);
    var entriesByName = entries.ToDictionary(entry => entry.Name, StringComparer.Ordinal);
    foreach (var (tutorial, snapshot, input) in created)
    {
      input.Body = WithTutorialLinks(input.Body, tutorialIds);
      var entry = entriesByName[input.Name];
      input.PrerequisiteIds = entry.Prerequisites.Select(name =>
      {
        if (!entriesByName.TryGetValue(name, out var prerequisite)
          || !tutorialIds.TryGetValue(prerequisite.SourceKey, out var id) || id == null)
          throw new InvalidOperationException($"Tutorial import prerequisite {name} does not exist.");
        return id.Value;
      }).ToList();
      if (await content.ValidateAsync(input, tutorial) is { } validationError)
        throw new InvalidOperationException($"Tutorial import rejected {tutorial.SourceKey}: {validationError}");
      content.UpdateSnapshot(snapshot, input);
      content.Apply(snapshot, tutorial);
    }
    await context.SaveChangesAsync();
    if (transaction != null) await transaction.CommitAsync();
  }

  private static string WithTutorialLinks(string body, IReadOnlyDictionary<string, int?> tutorialIds)
  {
    const string prefix = "/tutorials/";
    var links = Markdown.Parse(body, Pipeline).Descendants<LinkInline>()
      .Where(link => !link.IsImage && link.Url?.StartsWith(prefix, StringComparison.Ordinal) == true)
      .OrderByDescending(link => link.UrlSpan.Start);
    foreach (var link in links)
    {
      var url = link.Url!;
      var suffixIndex = url.IndexOfAny(['?', '#']);
      var number = suffixIndex < 0 ? url[prefix.Length..] : url[prefix.Length..suffixIndex];
      var sourceKey = $"guitardex:techniques:{number}";
      if (!tutorialIds.TryGetValue(sourceKey, out var id) || id == null)
        throw new InvalidOperationException($"Tutorial import link target {sourceKey} does not exist.");
      var suffix = suffixIndex < 0 ? string.Empty : url[suffixIndex..];
      body = body[..link.UrlSpan.Start] + $"/tutorials/{id.Value}{suffix}" + body[(link.UrlSpan.End + 1)..];
    }
    return body;
  }

  private static string WithNotation(ImportEntry entry, int number, string sourceText)
  {
    var prefix = $"https://raw.githubusercontent.com/robchendev/Guitardex/{SourceRevision}/public/img/t/";
    var images = Markdown.Parse(entry.Body, Pipeline).Descendants<LinkInline>()
      .Where(link => link.IsImage && link.Url?.StartsWith(prefix, StringComparison.Ordinal) == true).ToArray();
    if (images.Length != 1)
      throw new InvalidOperationException($"Tutorial import must contain one notation image for {entry.SourceKey}.");
    var wristThump = number is 4 or 5 or 19 or 25 ? "enabled" : "disabled";
    var thumbSlap = number is 1 or 2 or 3 or 12 or 13 or 23 or 24 or 25 ? "enabled" : "disabled";
    var fence = $"```tab\nwrist-thump: {wristThump}\nthumb-slap: {thumbSlap}\nstretch-force: 0.75\n---\n{sourceText.TrimEnd('\r', '\n')}\n```";
    return entry.Body[..images[0].Span.Start] + fence + entry.Body[(images[0].Span.End + 1)..];
  }

  private sealed record ImportEntry(string SourceKey, string SourceUrl, string Name, string Body, List<string> Tags, List<string> Prerequisites);
}
