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
  public Task<string?> ValidateAsync(TutorialCreateRevisionDto input, Tutorial? entity) => Validate(input, false);
  public Task<string?> ValidateDraftAsync(TutorialCreateRevisionDto input, Tutorial? entity) => Validate(input, true);
  public Task<string?> ValidateCommitAsync(TutorialRevision revision) => Validate(new TutorialCreateRevisionDto
  {
    Name = revision.Name,
    Body = revision.Body,
    TagIds = revision.Tags.Select(t => t.Id).ToList(),
    Comment = revision.RevisionMetadata.Comment
  }, false);

  private async Task<string?> Validate(TutorialCreateRevisionDto input, bool draft)
  {
    if (input.Name == null || input.Name.Length > 200 || (!draft && string.IsNullOrWhiteSpace(input.Name)))
      return "Name must contain between 1 and 200 characters.";
    if (input.Body == null || input.Body.Length > 100_000 || (!draft && string.IsNullOrWhiteSpace(input.Body)))
      return "Body must contain between 1 and 100000 characters.";
    if (TutorialMarkdown.Validate(input.Body) is { } mediaError) return mediaError;
    var scores = TutorialMarkdown.NotationIds(input.Body);
    if (await context.NotationScores.CountAsync(score => scores.Contains(score.Id)) != scores.Count)
      return "One or more notation scores do not exist.";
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
    => entity.Name != input.Name.Trim() || entity.Body != MultilineText.Normalize(input.Body)
      || !entity.Tags.Select(t => t.Id).Order().SequenceEqual(input.TagIds.Order());

  public TutorialRevision CreateSnapshot(int metadataId, Tutorial? entity, TutorialCreateRevisionDto input)
  {
    var revision = new TutorialRevision(metadataId) { TutorialId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }
  public void UpdateSnapshot(TutorialRevision revision, TutorialCreateRevisionDto input)
  {
    revision.Name = input.Name.Trim();
    revision.Body = MultilineText.Normalize(input.Body);
    SetTags(revision, tags);
    var scores = TutorialMarkdown.NotationIds(input.Body);
    foreach (var reference in revision.NotationReferences.Where(reference => !scores.Contains(reference.NotationScoreId)).ToList())
      revision.NotationReferences.Remove(reference);
    foreach (var id in scores.Where(id => revision.NotationReferences.All(reference => reference.NotationScoreId != id)))
      revision.NotationReferences.Add(new TutorialNotationReference { NotationScoreId = id });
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
    entity.Body = MultilineText.Normalize(revision.Body);
    SetTags(entity, revision.Tags);
  }
  public void Link(TutorialRevision revision, Tutorial entity) => revision.Tutorial = entity;
}
