using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services.RevisionContent;

public class BrandRevisionContent(
  DataContext context,
  IBrandRepository brands,
  ICountryRepository countries
) : IRevisionContent<Brand, BrandRevision, BrandCreateRevisionDto>
{
  public string EntityType => "Brand";
  public IQueryable<RevisionIdentity> Identities => context.BrandRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.BrandId,
    EntityType = "Brand",
    EntityName = r.Name
  });

  public int? GetEntityId(BrandRevision revision) => revision.BrandId;

  public Task<string?> ValidateAsync(BrandCreateRevisionDto input, int? entityId)
    => ValidateContentAsync(input.Name, input.CountryId, entityId);

  public Task<string?> ValidateApprovalAsync(BrandRevision revision)
    => ValidateContentAsync(revision.Name, revision.CountryId, revision.BrandId);

  private async Task<string?> ValidateContentAsync(string name, string? countryId, int? entityId)
  {
    if (string.IsNullOrWhiteSpace(name))
      return "Name must be provided";
    if (countryId != null && await countries.GetByIdAsync(countryId) == null)
      return $"Country ID {countryId} does not exist.";
    if (await brands.ExistsAsync(new BrandExistsParams { Name = name, CountryId = countryId, ExcludeId = entityId }))
      return $"Brand '{name}' already exists.";
    return null;
  }

  public bool HasChanges(Brand entity, BrandCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(BrandRevision revision, BrandCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseBrandEntity content, BrandCreateRevisionDto input)
    => content.Name != input.Name || content.Description != input.Description || content.CountryId != input.CountryId;

  public BrandRevision CreateSnapshot(int metadataId, int? entityId, BrandCreateRevisionDto input)
    => new(metadataId)
    {
      BrandId = entityId,
      Name = input.Name,
      Description = string.IsNullOrWhiteSpace(input.Description) ? null : input.Description,
      CountryId = input.CountryId
    };

  public void UpdateSnapshot(BrandRevision revision, BrandCreateRevisionDto input)
  {
    revision.Name = input.Name;
    revision.Description = input.Description;
    revision.CountryId = input.CountryId;
  }

  public Brand CreateEntity(BrandRevision revision)
  {
    var entity = new Brand();
    Apply(revision, entity);
    return entity;
  }

  public void Apply(BrandRevision revision, Brand entity)
  {
    entity.Name = revision.Name;
    entity.Description = revision.Description;
    entity.CountryId = revision.CountryId;
  }

  public void Link(BrandRevision revision, Brand entity) => revision.Brand = entity;
}
