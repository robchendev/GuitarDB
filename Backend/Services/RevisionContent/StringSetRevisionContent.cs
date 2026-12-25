using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services.RevisionContent;

public class StringSetRevisionContent(DataContext context, IStringSetRepository stringSets, IBrandRepository brands)
  : IRevisionContent<StringSet, StringSetRevision, StringSetCreateRevisionDto>
{
  public string EntityType => "String set";

  public IQueryable<RevisionIdentity> Identities => context.StringSetRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.StringSetId,
    EntityType = "String set",
    EntityName = ((r.Brand == null ? "" : r.Brand.Name + " ") + r.Name).Trim()
  });

  public int? GetEntityId(StringSetRevision revision) => revision.StringSetId;

  public Task<string?> ValidateAsync(StringSetCreateRevisionDto input, StringSet? entity)
    => ValidateAsync(input, entity, false);

  public Task<string?> ValidateAsync(StringSetCreateRevisionDto input, StringSet? entity, bool isHistoricalRevision)
    => ValidateContentAsync(input.Name, input.BrandId, entity?.Id, isHistoricalRevision);

  public Task<string?> ValidateDraftAsync(StringSetCreateRevisionDto input, StringSet? entity)
    => ValidateBrandAsync(input.BrandId);

  public Task<string?> ValidateCommitAsync(StringSetRevision revision)
    => ValidateContentAsync(revision.Name, revision.BrandId, revision.StringSetId);

  private async Task<string?> ValidateContentAsync(string name, int? brandId, int? entityId, bool isHistoricalRevision = false)
  {
    if (string.IsNullOrWhiteSpace(name)) return "String set model is required.";
    return await ValidateBrandAsync(brandId)
      ?? (!isHistoricalRevision && await stringSets.ExistsAsync(name.Trim(), brandId, entityId)
        ? $"String set '{name.Trim()}' already exists for this brand." : null);
  }

  private async Task<string?> ValidateBrandAsync(int? brandId)
    => brandId is int id && !await brands.ExistsByIdAsync(id) ? $"Brand ID {id} does not exist." : null;

  public bool HasChanges(StringSet entity, StringSetCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(StringSetRevision revision, StringSetCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseStringSetEntity content, StringSetCreateRevisionDto input)
    => content.BrandId != input.BrandId || content.Name != input.Name.Trim()
      || content.WrapMaterial != (input.WrapMaterial ?? "").Trim() || content.Gauge != (input.Gauge ?? "").Trim()
      || RevisionText.NormalizeDescription(content.Description) != RevisionText.NormalizeDescription(input.Description);

  public StringSetRevision CreateSnapshot(int metadataId, StringSet? entity, StringSetCreateRevisionDto input)
  {
    var revision = new StringSetRevision(metadataId) { StringSetId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(StringSetRevision revision, StringSetCreateRevisionDto input)
  {
    revision.BrandId = input.BrandId;
    revision.Name = input.Name.Trim();
    revision.WrapMaterial = (input.WrapMaterial ?? "").Trim();
    revision.Gauge = (input.Gauge ?? "").Trim();
    revision.Description = RevisionText.NormalizeDescription(input.Description);
  }

  public StringSet CreateEntity(StringSetRevision revision)
  {
    var stringSet = new StringSet();
    Apply(revision, stringSet);
    return stringSet;
  }

  public void Apply(StringSetRevision revision, StringSet entity)
  {
    entity.BrandId = revision.BrandId;
    entity.Name = revision.Name;
    entity.WrapMaterial = revision.WrapMaterial;
    entity.Gauge = revision.Gauge;
    entity.Description = revision.Description;
  }

  public void Link(StringSetRevision revision, StringSet entity) => revision.StringSet = entity;
}
