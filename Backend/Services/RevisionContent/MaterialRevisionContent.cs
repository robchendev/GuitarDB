using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Services;
using Backend.Repository;

namespace Backend.Services.RevisionContent;

public class MaterialRevisionContent(DataContext context, MaterialRepository materials)
  : IRevisionContent<Material, MaterialRevision, MaterialCreateRevisionDto>
{
  public string EntityType => "Material";
  public IQueryable<RevisionIdentity> Identities => context.MaterialRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.MaterialId,
    EntityType = "Material",
    EntityName = r.Name
  });

  public int? GetEntityId(MaterialRevision revision) => revision.MaterialId;

  public Task<string?> ValidateAsync(MaterialCreateRevisionDto input, Material? entity)
    => ValidateAsync(input, entity, false);

  public async Task<string?> ValidateAsync(MaterialCreateRevisionDto input, Material? entity, bool isHistoricalRevision)
    => ValidateCharacters(input.Name, input.Description)
      ?? await ValidatePublishedNameAsync(input.Name, entity?.Id, isHistoricalRevision);

  public Task<string?> ValidateDraftAsync(MaterialCreateRevisionDto input, Material? entity)
    => Task.FromResult(ValidateCharacters(input.Name, input.Description));

  public Task<string?> ValidateCommitAsync(MaterialRevision revision)
    => ValidatePublishedNameAsync(revision.Name, revision.MaterialId);

  private async Task<string?> ValidatePublishedNameAsync(string name, int? entityId, bool isHistoricalRevision = false)
  {
    name = name.Trim();
    if (name.Length == 0 || name.Any(char.IsControl))
      return "Name must contain 1 to 100 characters without control characters.";
    return !isHistoricalRevision && await materials.NameExistsAsync(name, entityId) ? $"Material '{name}' already exists." : null;
  }

  private static string? ValidateCharacters(string name, string? description)
    => name.Trim().Any(char.IsControl) ? "Name cannot contain control characters."
      : description?.Contains('\0') == true ? "Description cannot contain null characters." : null;

  private static string? NormalizeDescription(string? value)
    => string.IsNullOrWhiteSpace(value) ? null : MultilineText.Normalize(value);

  public bool HasChanges(Material entity, MaterialCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(MaterialRevision revision, MaterialCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseMaterialEntity content, MaterialCreateRevisionDto input)
    => content.Name != input.Name.Trim() || content.Description != NormalizeDescription(input.Description);

  public MaterialRevision CreateSnapshot(int metadataId, Material? entity, MaterialCreateRevisionDto input)
  {
    var revision = new MaterialRevision(metadataId) { MaterialId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(MaterialRevision revision, MaterialCreateRevisionDto input)
  {
    revision.Name = input.Name.Trim();
    revision.Description = NormalizeDescription(input.Description);
  }

  public Material CreateEntity(MaterialRevision revision)
    => new() { Name = revision.Name, Description = revision.Description };

  public void Apply(MaterialRevision revision, Material entity)
  {
    entity.Name = revision.Name;
    entity.Description = revision.Description;
  }

  public void Link(MaterialRevision revision, Material entity) => revision.Material = entity;
}
