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

public class GuitarRevisionContent(
  DataContext context,
  IGuitarRepository guitars,
  IBrandRepository brands,
  ILuthierRepository luthiers,
  ICountryRepository countries
) : IRevisionContent<Guitar, GuitarRevision, GuitarCreateRevisionDto>
{
  public string EntityType => "Guitar";
  public IQueryable<RevisionIdentity> Identities => context.GuitarRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.GuitarId,
    EntityType = "Guitar",
    EntityName = r.Name
  });

  public int? GetEntityId(GuitarRevision revision) => revision.GuitarId;

  public Task<string?> ValidateAsync(GuitarCreateRevisionDto input, Guitar? entity)
    => ValidateContentAsync(input.Name, input.CountryId, input.BrandId, input.LuthierId, entity?.Id);

  public Task<string?> ValidateApprovalAsync(GuitarRevision revision)
    => ValidateContentAsync(revision.Name, revision.CountryId, revision.BrandId, revision.LuthierId, revision.GuitarId);

  private async Task<string?> ValidateContentAsync(string name, string? countryId, int? brandId, int? luthierId, int? entityId)
  {
    if (string.IsNullOrWhiteSpace(name))
      return "Name must be provided";
    if (countryId != null && await countries.GetByIdAsync(countryId) == null)
      return $"Country ID {countryId} does not exist.";
    if (brandId != null && !await brands.ExistsByIdAsync(brandId.Value))
      return $"Brand ID {brandId} does not exist.";
    if (await guitars.ExistsAsync(new GuitarExistsParams
    {
      Name = name,
      BrandId = brandId,
      LuthierId = luthierId,
      ExcludeId = entityId
    }))
      return $"Guitar '{name}' already exists.";
    if (luthierId != null && !await luthiers.ExistsByIdAsync(luthierId.Value))
      return $"Luthier ID {luthierId} does not exist.";
    return null;
  }

  public bool HasChanges(Guitar entity, GuitarCreateRevisionDto input)
    => HasContentChanges(entity, input);

  public bool HasChanges(GuitarRevision revision, GuitarCreateRevisionDto input)
    => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseGuitarEntity content, GuitarCreateRevisionDto input)
    => content.Name != input.Name
      || RevisionText.NormalizeDescription(content.Description) != RevisionText.NormalizeDescription(input.Description)
      || content.BrandId != input.BrandId
      || content.CountryId != input.CountryId || content.LuthierId != input.LuthierId;

  public GuitarRevision CreateSnapshot(int metadataId, Guitar? entity, GuitarCreateRevisionDto input)
    => new(metadataId)
    {
      GuitarId = entity?.Id,
      BrandId = input.BrandId,
      Name = input.Name,
      Description = RevisionText.NormalizeDescription(input.Description),
      CountryId = input.CountryId,
      LuthierId = input.LuthierId
    };

  public void UpdateSnapshot(GuitarRevision revision, GuitarCreateRevisionDto input)
  {
    revision.Name = input.Name;
    revision.Description = RevisionText.NormalizeDescription(input.Description);
    revision.BrandId = input.BrandId;
    revision.CountryId = input.CountryId;
    revision.LuthierId = input.LuthierId;
  }

  public Guitar CreateEntity(GuitarRevision revision)
  {
    var entity = new Guitar();
    Apply(revision, entity);
    return entity;
  }

  public void Apply(GuitarRevision revision, Guitar entity)
  {
    entity.Name = revision.Name;
    entity.Description = RevisionText.NormalizeDescription(revision.Description);
    entity.BrandId = revision.BrandId;
    entity.CountryId = revision.CountryId;
    entity.LuthierId = revision.LuthierId;
  }

  public void Link(GuitarRevision revision, Guitar entity) => revision.Guitar = entity;
}
