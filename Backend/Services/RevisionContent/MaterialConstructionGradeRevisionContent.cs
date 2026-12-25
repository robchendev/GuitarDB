using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Services;
using Backend.Repository;

namespace Backend.Services.RevisionContent;

public class MaterialConstructionGradeRevisionContent(DataContext context, MaterialConstructionGradeRepository materials)
  : IRevisionContent<MaterialConstructionGrade, MaterialConstructionGradeRevision, MaterialConstructionGradeCreateRevisionDto>
{
  public string EntityType => "Construction / Grade";
  public IQueryable<RevisionIdentity> Identities => context.MaterialConstructionGradeRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.MaterialConstructionGradeId,
    EntityType = "Construction / Grade",
    EntityName = r.Name
  });

  public int? GetEntityId(MaterialConstructionGradeRevision revision) => revision.MaterialConstructionGradeId;

  public Task<string?> ValidateAsync(MaterialConstructionGradeCreateRevisionDto input, MaterialConstructionGrade? entity)
    => ValidateAsync(input, entity, false);

  public async Task<string?> ValidateAsync(
    MaterialConstructionGradeCreateRevisionDto input, MaterialConstructionGrade? entity, bool isHistoricalRevision)
    => ValidateCharacters(input.Name, input.Description)
      ?? await ValidatePublishedNameAsync(input.Name, entity?.Id, isHistoricalRevision);

  public Task<string?> ValidateDraftAsync(MaterialConstructionGradeCreateRevisionDto input, MaterialConstructionGrade? entity)
    => Task.FromResult(ValidateCharacters(input.Name, input.Description));

  public Task<string?> ValidateCommitAsync(MaterialConstructionGradeRevision revision)
    => ValidatePublishedNameAsync(revision.Name, revision.MaterialConstructionGradeId);

  private async Task<string?> ValidatePublishedNameAsync(string name, int? entityId, bool isHistoricalRevision = false)
  {
    name = name.Trim();
    if (name.Length == 0 || name.Any(char.IsControl))
      return "Name must contain 1 to 100 characters without control characters.";
    return !isHistoricalRevision && await materials.NameExistsAsync(name, entityId) ? $"Construction / Grade '{name}' already exists." : null;
  }

  private static string? ValidateCharacters(string name, string? description)
    => name.Trim().Any(char.IsControl) ? "Name cannot contain control characters."
      : description?.Contains('\0') == true ? "Description cannot contain null characters." : null;

  private static string? NormalizeDescription(string? value)
    => string.IsNullOrWhiteSpace(value) ? null : MultilineText.Normalize(value);

  public bool HasChanges(MaterialConstructionGrade entity, MaterialConstructionGradeCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(MaterialConstructionGradeRevision revision, MaterialConstructionGradeCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseMaterialConstructionGradeEntity content, MaterialConstructionGradeCreateRevisionDto input)
    => content.Name != input.Name.Trim() || content.Description != NormalizeDescription(input.Description);

  public MaterialConstructionGradeRevision CreateSnapshot(int metadataId, MaterialConstructionGrade? entity, MaterialConstructionGradeCreateRevisionDto input)
  {
    var revision = new MaterialConstructionGradeRevision(metadataId) { MaterialConstructionGradeId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(MaterialConstructionGradeRevision revision, MaterialConstructionGradeCreateRevisionDto input)
  {
    revision.Name = input.Name.Trim();
    revision.Description = NormalizeDescription(input.Description);
  }

  public MaterialConstructionGrade CreateEntity(MaterialConstructionGradeRevision revision)
    => new() { Name = revision.Name, Description = revision.Description };

  public void Apply(MaterialConstructionGradeRevision revision, MaterialConstructionGrade entity)
  {
    entity.Name = revision.Name;
    entity.Description = revision.Description;
  }

  public void Link(MaterialConstructionGradeRevision revision, MaterialConstructionGrade entity) => revision.MaterialConstructionGrade = entity;
}
