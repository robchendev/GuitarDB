using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services.RevisionContent;

public class TutorialRevisionContent(DataContext context)
  : IRevisionContent<Tutorial, TutorialRevision, TutorialCreateRevisionDto>
{
  private List<TutorialTag> tags = [];
  public string EntityType => "Tutorial";
  public IQueryable<RevisionIdentity> Identities => context.TutorialRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.TutorialId,
    EntityType = "Tutorial",
    EntityName = r.Name
  });
  public int? GetEntityId(TutorialRevision revision) => revision.TutorialId;
  public Task<string?> ValidateAsync(TutorialCreateRevisionDto input, Tutorial? entity) => Validate(input, entity?.Id, false);
  public Task<string?> ValidateDraftAsync(TutorialCreateRevisionDto input, Tutorial? entity) => Validate(input, entity?.Id, true);
  public Task<string?> ValidateCommitAsync(TutorialRevision revision) => Validate(new TutorialCreateRevisionDto
  {
    Name = revision.Name,
    Body = GzipText.Decompress(revision.Body),
    TagIds = revision.Tags.Select(t => t.Id).ToList(),
    PrerequisiteIds = revision.Prerequisites.Select(p => p.PrerequisiteId).ToList(),
    Comment = revision.RevisionMetadata.Comment
  }, revision.TutorialId, false);

  private async Task<string?> Validate(TutorialCreateRevisionDto input, int? tutorialId, bool draft)
  {
    if (input.Name == null || input.Name.Length > 200 || (!draft && string.IsNullOrWhiteSpace(input.Name)))
      return "Name must contain between 1 and 200 characters.";
    if (input.Body == null || (!draft && string.IsNullOrWhiteSpace(input.Body)))
      return "Body must contain between 1 and 100000 characters.";
    if (TutorialMarkdown.Validate(input.Body, draft) is { } mediaError) return mediaError;
    if (input.PrerequisiteIds == null || input.PrerequisiteIds.Any(id => id <= 0)
      || input.PrerequisiteIds.Distinct().Count() != input.PrerequisiteIds.Count)
      return "Prerequisite IDs must be positive and unique.";
    if (tutorialId is int id && input.PrerequisiteIds.Contains(id))
      return "A tutorial cannot require itself.";
    if (input.PrerequisiteIds.Count > 0 && await context.Tutorials.CountAsync(t =>
      input.PrerequisiteIds.Contains(t.Id) && t.Revisions.Any(r => r.RevisionMetadata.Status == Enums.RevisionStatus.Committed))
      != input.PrerequisiteIds.Count)
      return "One or more prerequisite tutorials do not exist.";
    if (input.TagIds == null || input.TagIds.Count > 100 || input.TagIds.Any(id => id <= 0)
      || input.TagIds.Distinct().Count() != input.TagIds.Count)
      return "Tag IDs must be positive, unique, and contain at most 100 entries.";
    tags = await context.TutorialTags.Where(t => input.TagIds.Contains(t.Id)).ToListAsync();
    if (tags.Any(tag => tag.IsGroupOnly))
      return "Tag groups cannot be assigned to tutorials.";
    return tags.Count == input.TagIds.Count ? null : "One or more tutorial tags do not exist.";
  }

  public bool HasChanges(Tutorial entity, TutorialCreateRevisionDto input) => Changed(entity, input);
  public bool HasChanges(TutorialRevision revision, TutorialCreateRevisionDto input) => Changed(revision, input);
  private static bool Changed(BaseTutorialEntity entity, TutorialCreateRevisionDto input)
    => entity.Name != input.Name.Trim() || GzipText.Decompress(entity.Body) != input.Body
      || !entity.Tags.Select(t => t.Id).Order().SequenceEqual(input.TagIds.Order())
      || !entity.Prerequisites.Select(p => p.PrerequisiteId).Order().SequenceEqual(input.PrerequisiteIds.Order());

  public TutorialRevision CreateSnapshot(int metadataId, Tutorial? entity, TutorialCreateRevisionDto input)
  {
    var revision = new TutorialRevision(metadataId) { TutorialId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }
  public void UpdateSnapshot(TutorialRevision revision, TutorialCreateRevisionDto input)
  {
    revision.Name = input.Name.Trim();
    revision.Body = GzipText.Compress(input.Body);
    SetTags(revision, tags);
    SetPrerequisites(revision, input.PrerequisiteIds);
  }
  private static void SetPrerequisites(BaseTutorialEntity entity, IEnumerable<int> values)
  {
    var desired = values.ToHashSet();
    foreach (var link in entity.Prerequisites.Where(p => !desired.Contains(p.PrerequisiteId)).ToList())
      entity.Prerequisites.Remove(link);
    foreach (var id in desired.Where(id => entity.Prerequisites.All(p => p.PrerequisiteId != id)))
      entity.Prerequisites.Add(new TutorialPrerequisite { PrerequisiteId = id });
  }
  private static void SetTags(BaseTutorialEntity entity, IEnumerable<TutorialTag> values)
  {
    var desired = values.ToList();
    foreach (var tag in entity.Tags.Where(t => desired.All(value => value.Id != t.Id)).ToList()) entity.Tags.Remove(tag);
    foreach (var tag in desired.Where(t => entity.Tags.All(value => value.Id != t.Id))) entity.Tags.Add(tag);
  }
  public Tutorial CreateEntity(TutorialRevision revision)
  {
    var entity = new Tutorial
    {
      CreatedAt = revision.RevisionMetadata.CreatedAt,
      CreatedById = revision.RevisionMetadata.CreatedById
    };
    Apply(revision, entity);
    return entity;
  }
  public void Apply(TutorialRevision revision, Tutorial entity)
  {
    entity.Name = revision.Name;
    entity.Body = revision.Body;
    SetTags(entity, revision.Tags);
    SetPrerequisites(entity, revision.Prerequisites.Select(p => p.PrerequisiteId));
  }
  public void Link(TutorialRevision revision, Tutorial entity) => revision.Tutorial = entity;
}
