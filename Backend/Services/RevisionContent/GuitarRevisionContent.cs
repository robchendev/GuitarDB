using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Backend.Interfaces.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services.RevisionContent;

public class GuitarRevisionContent(
  DataContext context,
  IGuitarRepository guitars,
  IBrandRepository brands,
  ILuthierRepository luthiers,
  ICountryRepository countries,
  IPickupRepository pickups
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
    => ValidateAsync(input, entity, false);

  public async Task<string?> ValidateAsync(GuitarCreateRevisionDto input, Guitar? entity, bool isHistoricalRevision)
    => await ValidateContentAsync(input.Name, input.CountryId, input.BrandId, input.LuthierId, entity?.Id,
        isHistoricalRevision: isHistoricalRevision)
      ?? await ValidateSpecificationsAsync(input.GuitarTypeId, input.GuitarBodyShapeId, input.GuitarBracingTypeId,
        input.NumberOfStrings, input.NumberOfFrets, input.ScaleLength, input.WeightGrams)
      ?? await ValidateMaterialsAsync(input)
      ?? await ValidatePickupsAsync(input.PickupIds)
      ?? await ValidateStringSetAsync(input.StringSetId);

  public async Task<string?> ValidateDraftAsync(GuitarCreateRevisionDto input, Guitar? entity)
    => await ValidateContentAsync(input.Name, input.CountryId, input.BrandId, input.LuthierId, entity?.Id, true)
      ?? await ValidateSpecificationsAsync(input.GuitarTypeId, input.GuitarBodyShapeId, input.GuitarBracingTypeId,
        input.NumberOfStrings, input.NumberOfFrets, input.ScaleLength, input.WeightGrams)
      ?? await ValidateMaterialsAsync(input, true)
      ?? await ValidatePickupsAsync(input.PickupIds)
      ?? await ValidateStringSetAsync(input.StringSetId);

  public async Task<string?> ValidateCommitAsync(GuitarRevision revision)
    => await ValidateContentAsync(revision.Name, revision.CountryId, revision.BrandId, revision.LuthierId, revision.GuitarId)
      ?? await ValidateSpecificationsAsync(revision.GuitarTypeId, revision.GuitarBodyShapeId, revision.GuitarBracingTypeId,
        revision.NumberOfStrings, revision.NumberOfFrets, revision.ScaleLength, revision.WeightGrams)
      ?? await ValidateMaterialsAsync(revision)
      ?? await ValidatePickupsAsync(revision.Pickups.Select(p => p.PickupId).ToArray())
      ?? await ValidateStringSetAsync(revision.StringSetId);

  private async Task<string?> ValidateStringSetAsync(int? stringSetId)
    => stringSetId is int id && !await context.StringSets.AnyAsync(s => s.Id == id)
      ? $"String set ID {id} does not exist." : null;

  private async Task<string?> ValidatePickupsAsync(int[] ids)
  {
    if (ids.Any(id => id <= 0))
      return "Pickup IDs must be greater than 0.";
    if (ids.ToHashSet().Count != ids.Length)
      return "Select each pickup only once.";
    return ids.Length > 0 && !await pickups.AllExistAsync(ids) ? "One or more pickups do not exist." : null;
  }

  private async Task<string?> ValidateMaterialsAsync(IGuitarMaterials content, bool draft = false)
  {
    var selections = GuitarMaterialContent.Selections(content);
    foreach (var selection in selections)
    {
      if (!draft && selection.Material == null && selection.ConstructionGrade != null)
        return $"{selection.Part} material is required when construction / grade is specified.";
    }
    var materials = selections.Select(s => s.Material).OfType<int>().Distinct().ToArray();
    var constructionGrades = selections.Select(s => s.ConstructionGrade).OfType<int>().Distinct().ToArray();
    if (materials.Length > 0 && !await guitars.MaterialsExistAsync(materials))
      return "One or more material IDs do not exist.";
    if (constructionGrades.Length > 0 && !await guitars.MaterialConstructionGradesExistAsync(constructionGrades))
      return "One or more construction / grade IDs do not exist.";
    return null;
  }

  private async Task<string?> ValidateSpecificationsAsync(
    int? typeId, int? bodyShapeId, int? bracingTypeId, int? strings, int? frets, decimal? scaleLength, int? weightGrams)
  {
    if (strings < 1)
      return "Number of strings must be greater than 0.";
    if (frets < 0)
      return "Number of frets must be 0 or greater.";
    if (scaleLength is decimal scale && (scale < 0.001m || scale > 9999.999m || decimal.Round(scale, 3) != scale))
      return "Scale length must be between 0.001 and 9999.999 mm with at most 3 decimal places.";
    if (weightGrams < 1)
      return "Weight must be greater than 0 grams.";
    if (typeId != null && !await guitars.GuitarTypeExistsAsync(typeId.Value))
      return $"Guitar type ID {typeId} does not exist.";
    if (bodyShapeId != null && !await guitars.GuitarBodyShapeExistsAsync(bodyShapeId.Value))
      return $"Body shape ID {bodyShapeId} does not exist.";
    if (bracingTypeId != null && !await guitars.GuitarBracingTypeExistsAsync(bracingTypeId.Value))
      return $"Bracing type ID {bracingTypeId} does not exist.";
    return null;
  }

  private async Task<string?> ValidateContentAsync(string name, string? countryId, int? brandId, int? luthierId,
    int? entityId, bool draft = false, bool isHistoricalRevision = false)
  {
    if (!draft && string.IsNullOrWhiteSpace(name))
      return "Name must be provided";
    if (countryId != null && await countries.GetByIdAsync(countryId) == null)
      return $"Country ID {countryId} does not exist.";
    if (brandId != null && !await brands.ExistsByIdAsync(brandId.Value))
      return $"Brand ID {brandId} does not exist.";
    if (!draft && !isHistoricalRevision && await guitars.ExistsAsync(new GuitarExistsParams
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
      || content.CountryId != input.CountryId || content.LuthierId != input.LuthierId
      || content.GuitarTypeId != input.GuitarTypeId
      || content.GuitarBodyShapeId != input.GuitarBodyShapeId
      || content.GuitarBracingTypeId != input.GuitarBracingTypeId
      || content.NumberOfStrings != input.NumberOfStrings
      || content.NumberOfFrets != input.NumberOfFrets
      || content.ScaleLength != input.ScaleLength
      || content.IsLeftHanded != input.IsLeftHanded
      || content.WeightGrams != input.WeightGrams
      || GuitarMaterialContent.HasChanges(content, input)
      || content.StringSetId != input.StringSetId
      || !content.Pickups.Select(p => p.PickupId).ToHashSet().SetEquals(input.PickupIds);

  public GuitarRevision CreateSnapshot(int metadataId, Guitar? entity, GuitarCreateRevisionDto input)
  {
    var revision = new GuitarRevision(metadataId)
    {
      GuitarId = entity?.Id
    };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(GuitarRevision revision, GuitarCreateRevisionDto input)
  {
    revision.Name = input.Name;
    revision.Description = RevisionText.NormalizeDescription(input.Description);
    revision.BrandId = input.BrandId;
    revision.CountryId = input.CountryId;
    revision.LuthierId = input.LuthierId;
    revision.GuitarTypeId = input.GuitarTypeId;
    revision.GuitarBodyShapeId = input.GuitarBodyShapeId;
    revision.GuitarBracingTypeId = input.GuitarBracingTypeId;
    revision.NumberOfStrings = input.NumberOfStrings;
    revision.NumberOfFrets = input.NumberOfFrets;
    revision.ScaleLength = input.ScaleLength;
    revision.IsLeftHanded = input.IsLeftHanded;
    revision.WeightGrams = input.WeightGrams;
    GuitarMaterialContent.Copy(input, revision);
    SyncPickups(revision.Pickups, input.PickupIds);
    revision.StringSetId = input.StringSetId;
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
    entity.GuitarTypeId = revision.GuitarTypeId;
    entity.GuitarBodyShapeId = revision.GuitarBodyShapeId;
    entity.GuitarBracingTypeId = revision.GuitarBracingTypeId;
    entity.NumberOfStrings = revision.NumberOfStrings;
    entity.NumberOfFrets = revision.NumberOfFrets;
    entity.ScaleLength = revision.ScaleLength;
    entity.IsLeftHanded = revision.IsLeftHanded;
    entity.WeightGrams = revision.WeightGrams;
    GuitarMaterialContent.Copy(revision, entity);
    SyncPickups(entity.Pickups, revision.Pickups.Select(p => p.PickupId));
    entity.StringSetId = revision.StringSetId;
  }

  private static void SyncPickups(ICollection<GuitarPickup> links, IEnumerable<int> ids)
  {
    var pending = ids.ToHashSet();
    foreach (var link in links.ToArray())
      if (!pending.Remove(link.PickupId)) links.Remove(link);
    foreach (var id in pending)
      links.Add(new GuitarPickup { PickupId = id });
  }

  public void Link(GuitarRevision revision, Guitar entity) => revision.Guitar = entity;
}
