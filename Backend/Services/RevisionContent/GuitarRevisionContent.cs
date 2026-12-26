using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Entities;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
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
      ?? await ValidateSpecificationsAsync(input, false)
      ?? await ValidateMaterialsAsync(input, false)
      ?? await ValidatePickupsAsync(input.Pickups)
      ?? await ValidateStringSetAsync(input.StringSetId)
      ?? await ValidateTunerMachineHeadAsync(input.TunerMachineHeadId);

  public async Task<string?> ValidateDraftAsync(GuitarCreateRevisionDto input, Guitar? entity)
    => await ValidateContentAsync(input.Name, input.CountryId, input.BrandId, input.LuthierId, entity?.Id, true)
      ?? await ValidateSpecificationsAsync(input, true)
      ?? await ValidateMaterialsAsync(input, true)
      ?? await ValidatePickupsAsync(input.Pickups)
      ?? await ValidateStringSetAsync(input.StringSetId)
      ?? await ValidateTunerMachineHeadAsync(input.TunerMachineHeadId);

  public async Task<string?> ValidateCommitAsync(GuitarRevision revision)
    => await ValidateContentAsync(revision.Name, revision.CountryId, revision.BrandId, revision.LuthierId, revision.GuitarId)
      ?? await ValidateSpecificationsAsync(revision, false)
      ?? await ValidateMaterialsAsync(revision, false)
      ?? await ValidatePickupsAsync(InstallationInputs(revision.Pickups))
      ?? await ValidateStringSetAsync(revision.StringSetId)
      ?? await ValidateTunerMachineHeadAsync(revision.TunerMachineHeadId);

  public Task<string?> ValidateCommittedEditAsync(GuitarRevision revision, GuitarCreateRevisionDto input)
    => Task.FromResult(ValidateInstallationSelections(input.Pickups) ?? (revision.GuitarType != input.GuitarType
      ? "Changing a committed guitar type requires a new revision."
      : !InstallationInputs(revision.Pickups).SequenceEqual(NormalizeInstallations(input.Pickups))
        ? "Pickup installation changes require a new revision."
        : revision.BrandId != input.BrandId || revision.LuthierId != input.LuthierId || revision.CountryId != input.CountryId
          || revision.TunerMachineHeadId != input.TunerMachineHeadId
          || !GuitarSpecificationContent.Values(revision).SequenceEqual(GuitarSpecificationContent.Values(input))
          || GuitarMaterialContent.HasChanges(revision, input)
            ? "Guitar specification and relationship changes require a new revision." : null));

  private async Task<string?> ValidateStringSetAsync(int? stringSetId)
    => stringSetId is int id && !await context.StringSets.AnyAsync(s => s.Id == id)
      ? $"String set ID {id} does not exist." : null;

  private async Task<string?> ValidateTunerMachineHeadAsync(int? tunerMachineHeadId)
    => tunerMachineHeadId is int id && !await context.TunerMachineHeads.AnyAsync(t => t.Id == id)
      ? $"Tuner machine head ID {id} does not exist." : null;

  private async Task<string?> ValidatePickupsAsync(IEnumerable<GuitarPickupInput> installations)
  {
    if (ValidateInstallationSelections(installations) is { } error)
      return error;
    var ids = installations.Select(p => p.PickupId).OfType<int>().Distinct().ToArray();
    return ids.Length > 0 && !await pickups.AllExistAsync(ids) ? "One or more pickups do not exist." : null;
  }

  private static string? ValidateInstallationSelections(IEnumerable<GuitarPickupInput> installations)
  {
    if (installations.Any(p => p == null))
      return "Each pickup installation must be an object.";
    var normalized = NormalizeInstallations(installations);
    foreach (var installation in normalized)
    {
      if (installation.PickupId.HasValue == (installation.PickupText != null))
        return "Each pickup installation requires either a pickup or nonblank pickup text.";
      if (installation.PickupId <= 0)
        return "Pickup IDs must be greater than 0.";
      if (installation.PickupText is { } text &&
        (text.Length > GuitarSpecificationContent.MaximumPickupTextLength || text.Contains('\n') || text.Any(char.IsControl)))
        return "Pickup text must be a single line of at most 100 characters.";
      if (installation.Position is { } position && !Enum.IsDefined(position))
        return "Invalid pickup position.";
    }
    return null;
  }

  private async Task<string?> ValidateMaterialsAsync(IGuitarSpecifications content, bool draft)
  {
    var selections = GuitarMaterialContent.Selections(content);
    foreach (var selection in selections)
    {
      if (selection.Material <= 0 || selection.ConstructionGrade <= 0)
        return "Material and construction / grade IDs must be greater than 0.";
      if (!draft && selection.Material == null && selection.ConstructionGrade != null)
        return $"{selection.Part} material is required when construction / grade is specified.";
    }
    var materials = selections.Select(s => s.Material).OfType<int>().Distinct().ToArray();
    var grades = selections.Select(s => s.ConstructionGrade).OfType<int>().Distinct().ToArray();
    if (materials.Length > 0 && !await guitars.MaterialsExistAsync(materials))
      return "One or more material IDs do not exist.";
    return grades.Length > 0 && !await guitars.MaterialConstructionGradesExistAsync(grades)
      ? "One or more construction / grade IDs do not exist." : null;
  }

  private async Task<string?> ValidateSpecificationsAsync(IGuitarSpecifications content, bool draft)
  {
    if (!Enum.IsDefined(content.GuitarType))
      return "A valid guitar type is required.";
    if (content.NumberOfStrings < 1)
      return "Number of strings must be greater than 0.";
    if (content.NumberOfFrets < 0)
      return "Number of frets must be 0 or greater.";
    if (content.WeightGrams < 1)
      return "Weight must be greater than 0 grams.";
    foreach (var (name, measurement) in new[]
    {
      ("Scale length", content.ScaleLength), ("Nut width", content.NutWidthMm),
      ("Fingerboard radius", content.FingerboardRadiusMm), ("Fingerboard end radius", content.FingerboardEndRadiusMm)
    })
      if (measurement is { } value && (value < GuitarSpecificationContent.MinimumDimension
        || value > GuitarSpecificationContent.MaximumDimension
        || decimal.Round(value, GuitarSpecificationContent.DimensionDecimalPlaces) != value))
        return $"{name} must be between 0.001 and 9999.999 mm with at most 3 decimal places.";
    if (content.TunerGearRatio is { } ratio && (ratio < GuitarSpecificationContent.MinimumGearRatio
      || ratio > GuitarSpecificationContent.MaximumGearRatio
      || decimal.Round(ratio, GuitarSpecificationContent.GearRatioDecimalPlaces) != ratio))
      return "Tuner gear ratio must be between 0.01 and 999.99 with at most 2 decimal places.";
    if (content.NeckJoint is { } joint && !Enum.IsDefined(joint))
      return "Invalid neck joint.";
    if (content.FingerboardRadiusType is { } radiusType && !Enum.IsDefined(radiusType))
      return "Invalid fingerboard radius type.";
    if (content.FingerboardRadiusType is null or FingerboardRadiusType.Flat &&
      (content.FingerboardRadiusMm != null || content.FingerboardEndRadiusMm != null))
      return "Fingerboard radii require a constant or compound radius type.";
    if (content.FingerboardRadiusType == FingerboardRadiusType.Constant && content.FingerboardEndRadiusMm != null)
      return "A constant fingerboard radius has no ending radius.";
    if (content is IHollowGuitarSpecifications hollow)
    {
      if (hollow.BodyConstruction is { } construction && !Enum.IsDefined(construction))
        return "Invalid hollow body construction.";
      if (!draft && content.GuitarType == GuitarType.HollowOrSemiHollowElectric && hollow.BodyConstruction == null)
        return "Hollow or semi-hollow construction is required.";
    }
    if (content.GuitarBodyShapeId is { } bodyShape && !await guitars.GuitarBodyShapeExistsAsync(bodyShape))
      return $"Body shape ID {bodyShape} does not exist.";
    if (GuitarMaterialContent.Resonant(content)?.GuitarBracingTypeId is { } bracing && !await guitars.GuitarBracingTypeExistsAsync(bracing))
      return $"Bracing type ID {bracing} does not exist.";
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

  public bool HasChanges(Guitar entity, GuitarCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(GuitarRevision revision, GuitarCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseGuitarEntity content, GuitarCreateRevisionDto input)
    => content.Name != input.Name
      || GuitarSpecificationContent.NormalizeText(content.Description) != GuitarSpecificationContent.NormalizeText(input.Description)
      || content.BrandId != input.BrandId || content.CountryId != input.CountryId || content.LuthierId != input.LuthierId
      || content.TunerMachineHeadId != input.TunerMachineHeadId
      || !GuitarSpecificationContent.Values(content).SequenceEqual(GuitarSpecificationContent.Values(input))
      || GuitarMaterialContent.HasChanges(content, input)
      || !InstallationInputs(content.Pickups).SequenceEqual(NormalizeInstallations(input.Pickups));

  public GuitarRevision CreateSnapshot(int metadataId, Guitar? entity, GuitarCreateRevisionDto input)
  {
    GuitarRevision revision = input.GuitarType switch
    {
      GuitarType.Acoustic => new AcousticGuitarRevision(metadataId),
      GuitarType.Classical => new ClassicalGuitarRevision(metadataId),
      GuitarType.SolidBodyElectric => new SolidBodyElectricGuitarRevision(metadataId),
      GuitarType.HollowOrSemiHollowElectric => new HollowOrSemiHollowElectricGuitarRevision(metadataId),
      _ => throw new ArgumentOutOfRangeException(nameof(input), "Invalid guitar type.")
    };
    revision.GuitarId = entity?.Id;
    UpdateSnapshot(revision, input);
    return revision;
  }

  public GuitarRevision MapSnapshot(GuitarRevision revision, GuitarCreateRevisionDto input)
  {
    if (revision.GuitarType == input.GuitarType)
    {
      UpdateSnapshot(revision, input);
      return revision;
    }
    var replacement = CreateSnapshot(revision.Id, null, input);
    replacement.GuitarId = revision.GuitarId;
    replacement.Guitar = revision.Guitar;
    replacement.RevisionMetadata = revision.RevisionMetadata;
    return replacement;
  }

  public void UpdateSnapshot(GuitarRevision revision, GuitarCreateRevisionDto input)
  {
    revision.Name = input.Name;
    revision.Description = GuitarSpecificationContent.NormalizeText(input.Description);
    revision.BrandId = input.BrandId;
    revision.CountryId = input.CountryId;
    revision.LuthierId = input.LuthierId;
    revision.TunerMachineHeadId = input.TunerMachineHeadId;
    GuitarSpecificationContent.Copy(input, revision);
    SyncPickups(revision.Pickups, NormalizeInstallations(input.Pickups));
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
    entity.Description = GuitarSpecificationContent.NormalizeText(revision.Description);
    entity.BrandId = revision.BrandId;
    entity.CountryId = revision.CountryId;
    entity.LuthierId = revision.LuthierId;
    entity.TunerMachineHeadId = revision.TunerMachineHeadId;
    entity.GuitarType = revision.GuitarType;
    GuitarSpecificationContent.Copy(revision, entity);
    SyncPickups(entity.Pickups, InstallationInputs(revision.Pickups));
  }

  private static GuitarPickupInput[] NormalizeInstallations(IEnumerable<GuitarPickupInput> installations)
    => installations.Select(p => p with { PickupText = GuitarSpecificationContent.NormalizeText(p.PickupText) }).ToArray();

  private static GuitarPickupInput[] InstallationInputs(IEnumerable<GuitarPickup> installations)
    => installations.OrderBy(p => p.Ordinal).Select(p => new GuitarPickupInput
    {
      PickupId = p.PickupId,
      PickupText = p.PickupText,
      Position = p.Position
    }).ToArray();

  private static void SyncPickups(ICollection<GuitarPickup> links, IReadOnlyList<GuitarPickupInput> installations)
  {
    var slots = links.ToDictionary(p => p.Ordinal);
    foreach (var link in links.Where(p => p.Ordinal >= installations.Count).ToArray())
      links.Remove(link);
    for (var ordinal = 0; ordinal < installations.Count; ordinal++)
    {
      if (!slots.TryGetValue(ordinal, out var link))
      {
        link = new GuitarPickup { Ordinal = ordinal };
        links.Add(link);
      }
      var installation = installations[ordinal];
      link.PickupId = installation.PickupId;
      link.PickupText = installation.PickupText;
      link.Position = installation.Position;
    }
  }

  public void Link(GuitarRevision revision, Guitar entity) => revision.Guitar = entity;
}
