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

  public async Task<bool> ReferencesReadyAsync(GuitarRevision revision)
    => (revision.BrandRevisionId == null || await context.BrandRevisions.AnyAsync(r => r.Id == revision.BrandRevisionId
      && r.RevisionMetadata.Status == Enums.RevisionStatus.Committed && r.BrandId != null))
      && (revision.LuthierRevisionId == null || await context.LuthierRevisions.AnyAsync(r => r.Id == revision.LuthierRevisionId
      && r.RevisionMetadata.Status == Enums.RevisionStatus.Committed && r.LuthierId != null));

  public async Task<bool> IsVerifiedAsync(int userId, Guitar? original, GuitarRevision proposal)
  {
    if (proposal.GuitarId != null && await context.UserGuitarVerifications.AnyAsync(v =>
      v.UserId == userId && v.GuitarId == proposal.GuitarId)) return true;
    var brandId = proposal.BrandId ?? (proposal.BrandRevisionId == null ? null
      : await context.BrandRevisions.Where(r => r.Id == proposal.BrandRevisionId).Select(r => r.BrandId).SingleAsync());
    var luthierId = proposal.LuthierId ?? (proposal.LuthierRevisionId == null ? null
      : await context.LuthierRevisions.Where(r => r.Id == proposal.LuthierRevisionId).Select(r => r.LuthierId).SingleAsync());
    return (original == null || await HasMakerScopeAsync(userId, original.BrandId, original.LuthierId))
      && await HasMakerScopeAsync(userId, brandId, luthierId);
  }

  private Task<bool> HasMakerScopeAsync(int userId, int? brandId, int? luthierId)
    => context.UserBrandVerifications.Where(v => v.UserId == userId && v.BrandId == brandId && v.Extended).Select(v => v.UserId)
      .Concat(context.UserLuthierVerifications.Where(v => v.UserId == userId && v.LuthierId == luthierId && v.Extended).Select(v => v.UserId))
      .AnyAsync();

  public async Task<string?> ValidateAsync(GuitarCreateRevisionDto input, Guitar? entity)
    => await ValidateContentAsync(input.Name, input.CountryId, input.BrandId, input.LuthierId, entity?.Id,
        pending: input.BrandRevisionId != null || input.LuthierRevisionId != null)
      ?? await ValidateSpecificationsAsync(input.GuitarTypeId, input.GuitarBodyShapeId, input.GuitarBracingTypeId,
        input.NumberOfStrings, input.NumberOfFrets, input.ScaleLength, input.WeightGrams)
      ?? await ValidateMaterialsAsync(input);

  public async Task<string?> ValidateDraftAsync(GuitarCreateRevisionDto input, Guitar? entity)
    => await ValidateContentAsync(input.Name, input.CountryId, input.BrandId, input.LuthierId, entity?.Id, true)
      ?? await ValidateSpecificationsAsync(input.GuitarTypeId, input.GuitarBodyShapeId, input.GuitarBracingTypeId,
        input.NumberOfStrings, input.NumberOfFrets, input.ScaleLength, input.WeightGrams)
      ?? await ValidateMaterialsAsync(input, true);

  public async Task<string?> ValidateApprovalAsync(GuitarRevision revision)
    => await ValidateContentAsync(revision.Name, revision.CountryId, revision.BrandId, revision.LuthierId, revision.GuitarId)
      ?? await ValidateSpecificationsAsync(revision.GuitarTypeId, revision.GuitarBodyShapeId, revision.GuitarBracingTypeId,
        revision.NumberOfStrings, revision.NumberOfFrets, revision.ScaleLength, revision.WeightGrams)
      ?? await ValidateMaterialsAsync(revision);

  private IQueryable<PendingTarget> BrandTargets => context.BrandRevisions.Select(r => new PendingTarget
  {
    RevisionId = r.Id,
    EntityId = r.BrandId,
    ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
    AuthorId = r.RevisionMetadata.CreatedById,
    Status = r.RevisionMetadata.Status
  });
  private IQueryable<PendingTarget> LuthierTargets => context.LuthierRevisions.Select(r => new PendingTarget
  {
    RevisionId = r.Id,
    EntityId = r.LuthierId,
    ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
    AuthorId = r.RevisionMetadata.CreatedById,
    Status = r.RevisionMetadata.Status
  });

  public async Task<string?> ValidateReferencesAsync(GuitarCreateRevisionDto input, int authorId, GuitarRevision? existing)
    => await PendingReferences.ValidateAsync(BrandTargets,
        input.BrandRevisionId is int brand ? [brand] : [],
        existing?.BrandRevisionId is int oldBrand ? [oldBrand] : [], authorId)
      ?? await PendingReferences.ValidateAsync(LuthierTargets,
        input.LuthierRevisionId is int luthier ? [luthier] : [],
        existing?.LuthierRevisionId is int oldLuthier ? [oldLuthier] : [], authorId);

  public async Task<string?> ResolveReferencesAsync(GuitarRevision revision)
  {
    if (revision.BrandRevisionId is int brandId)
    {
      var target = await BrandTargets.SingleAsync(r => r.RevisionId == brandId);
      var error = PendingReferences.ApprovalError([target], "Brand");
      if (error != null) return error;
      revision.BrandId = target.EntityId;
      revision.BrandRevisionId = null;
    }
    if (revision.LuthierRevisionId is int luthierId)
    {
      var target = await LuthierTargets.SingleAsync(r => r.RevisionId == luthierId);
      var error = PendingReferences.ApprovalError([target], "Luthier");
      if (error != null) return error;
      revision.LuthierId = target.EntityId;
      revision.LuthierRevisionId = null;
    }
    return null;
  }

  private async Task<string?> ValidateMaterialsAsync(IGuitarMaterials content, bool draft = false)
  {
    var selections = GuitarMaterialContent.Selections(content);
    foreach (var selection in selections)
    {
      if (!draft && selection.Material == null && (selection.Construction != null || selection.Grade != null))
        return $"{selection.Part} material is required when construction or grade is specified.";
    }
    var materials = selections.Select(s => s.Material).OfType<int>().Distinct().ToArray();
    var constructions = selections.Select(s => s.Construction).OfType<int>().Distinct().ToArray();
    var grades = selections.Select(s => s.Grade).OfType<int>().Distinct().ToArray();
    if (materials.Length > 0 && !await guitars.MaterialsExistAsync(materials))
      return "One or more material IDs do not exist.";
    if (constructions.Length > 0 && !await guitars.MaterialConstructionsExistAsync(constructions))
      return "One or more material construction IDs do not exist.";
    if (grades.Length > 0 && !await guitars.MaterialGradesExistAsync(grades))
      return "One or more material grade IDs do not exist.";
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

  private async Task<string?> ValidateContentAsync(string name, string? countryId, int? brandId, int? luthierId, int? entityId, bool draft = false, bool pending = false)
  {
    if (!draft && string.IsNullOrWhiteSpace(name))
      return "Name must be provided";
    if (countryId != null && await countries.GetByIdAsync(countryId) == null)
      return $"Country ID {countryId} does not exist.";
    if (brandId != null && !await brands.ExistsByIdAsync(brandId.Value))
      return $"Brand ID {brandId} does not exist.";
    if (!draft && !pending && await guitars.ExistsAsync(new GuitarExistsParams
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
    => HasContentChanges(entity, input) || input.BrandRevisionId != null || input.LuthierRevisionId != null;

  public bool HasChanges(GuitarRevision revision, GuitarCreateRevisionDto input)
    => HasContentChanges(revision, input) || revision.BrandRevisionId != input.BrandRevisionId || revision.LuthierRevisionId != input.LuthierRevisionId;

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
      || GuitarMaterialContent.HasChanges(content, input);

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
    revision.BrandRevisionId = input.BrandRevisionId;
    revision.LuthierRevisionId = input.LuthierRevisionId;
    revision.GuitarTypeId = input.GuitarTypeId;
    revision.GuitarBodyShapeId = input.GuitarBodyShapeId;
    revision.GuitarBracingTypeId = input.GuitarBracingTypeId;
    revision.NumberOfStrings = input.NumberOfStrings;
    revision.NumberOfFrets = input.NumberOfFrets;
    revision.ScaleLength = input.ScaleLength;
    revision.IsLeftHanded = input.IsLeftHanded;
    revision.WeightGrams = input.WeightGrams;
    GuitarMaterialContent.Copy(input, revision);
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
  }

  public void Link(GuitarRevision revision, Guitar entity) => revision.Guitar = entity;
}
