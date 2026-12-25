using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services.RevisionContent;

public class PickupRevisionContent(DataContext context, IPickupRepository pickups, IBrandRepository brands)
  : IRevisionContent<Pickup, PickupRevision, PickupCreateRevisionDto>
{
  public string EntityType => "Pickup";

  public IQueryable<RevisionIdentity> Identities => context.PickupRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.PickupId,
    EntityType = "Pickup",
    EntityName = ((r.Brand == null ? "" : r.Brand.Name) + " " + r.Name).Trim()
  });

  public int? GetEntityId(PickupRevision revision) => revision.PickupId;

  public Task<string?> ValidateAsync(PickupCreateRevisionDto input, Pickup? entity)
    => ValidateAsync(input, entity, false);

  public Task<string?> ValidateAsync(PickupCreateRevisionDto input, Pickup? entity, bool isHistoricalRevision)
    => ValidateContentAsync(input.Name, input.BrandId, input.SensingTechnologies,
      input.MagneticCoilConstruction, input.PowerRequirement, entity?.Id, isHistoricalRevision);

  public async Task<string?> ValidateDraftAsync(PickupCreateRevisionDto input, Pickup? entity)
    => ValidateClassifications(input.SensingTechnologies, input.MagneticCoilConstruction, input.PowerRequirement)
      ?? await ValidateBrandAsync(input.BrandId);

  public Task<string?> ValidateCommittedEditAsync(PickupRevision revision, PickupCreateRevisionDto input)
    => Task.FromResult<string?>(SameTechnologies(revision.SensingTechnologies, input.SensingTechnologies)
      && revision.MagneticCoilConstruction == input.MagneticCoilConstruction
      && revision.PowerRequirement == input.PowerRequirement
      ? null : "Changes to pickup classifications require a new revision.");

  public Task<string?> ValidateCommitAsync(PickupRevision revision)
    => ValidateContentAsync(revision.Name, revision.BrandId, revision.SensingTechnologies,
      revision.MagneticCoilConstruction, revision.PowerRequirement, revision.PickupId);

  private async Task<string?> ValidateContentAsync(
    string name, int? brandId, PickupSensingTechnology[]? sensingTechnologies,
    MagneticCoilConstruction? magneticCoilConstruction, PickupPowerRequirement? powerRequirement,
    int? entityId, bool isHistoricalRevision = false)
  {
    if (string.IsNullOrWhiteSpace(name)) return "Pickup model is required.";
    return ValidateClassifications(sensingTechnologies, magneticCoilConstruction, powerRequirement)
      ?? await ValidateBrandAsync(brandId)
      ?? (!isHistoricalRevision && await pickups.ExistsAsync(name.Trim(), brandId, entityId)
        ? $"Pickup '{name.Trim()}' already exists for this brand." : null);
  }

  private static string? ValidateClassifications(PickupSensingTechnology[]? sensingTechnologies,
    MagneticCoilConstruction? magneticCoilConstruction, PickupPowerRequirement? powerRequirement)
  {
    if (sensingTechnologies is { } technologies &&
      (technologies.Length == 0 || technologies.Any(value => !Enum.IsDefined(value))
        || technologies.Distinct().Count() != technologies.Length))
      return "Sensing technologies must contain unique, valid selections.";
    if (magneticCoilConstruction is { } construction)
    {
      if (!Enum.IsDefined(construction)) return "Invalid magnetic coil construction.";
      if (sensingTechnologies?.Contains(PickupSensingTechnology.Magnetic) != true)
        return "Magnetic coil construction requires magnetic sensing.";
    }
    if (powerRequirement is { } power && !Enum.IsDefined(power))
      return "Invalid pickup power requirement.";
    return null;
  }

  private async Task<string?> ValidateBrandAsync(int? brandId)
    => brandId is int id && !await brands.ExistsByIdAsync(id) ? $"Brand ID {id} does not exist." : null;

  public bool HasChanges(Pickup entity, PickupCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(PickupRevision revision, PickupCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BasePickupEntity content, PickupCreateRevisionDto input)
    => content.BrandId != input.BrandId || content.Name != input.Name.Trim()
      || !SameTechnologies(content.SensingTechnologies, input.SensingTechnologies)
      || content.MagneticCoilConstruction != input.MagneticCoilConstruction
      || content.PowerRequirement != input.PowerRequirement
      || NormalizeDescription(content.Description) != NormalizeDescription(input.Description);

  private static bool SameTechnologies(PickupSensingTechnology[]? first, PickupSensingTechnology[]? second)
    => first is null ? second is null : second is not null && first.SequenceEqual(second);

  private static string? NormalizeDescription(string? value)
    => string.IsNullOrWhiteSpace(value) ? null : MultilineText.Normalize(value);

  public PickupRevision CreateSnapshot(int metadataId, Pickup? entity, PickupCreateRevisionDto input)
  {
    var revision = new PickupRevision(metadataId) { PickupId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(PickupRevision revision, PickupCreateRevisionDto input)
  {
    revision.BrandId = input.BrandId;
    revision.Name = input.Name.Trim();
    revision.SensingTechnologies = input.SensingTechnologies?.ToArray();
    revision.MagneticCoilConstruction = input.MagneticCoilConstruction;
    revision.PowerRequirement = input.PowerRequirement;
    revision.Description = NormalizeDescription(input.Description);
  }

  public Pickup CreateEntity(PickupRevision revision)
  {
    var pickup = new Pickup();
    Apply(revision, pickup);
    return pickup;
  }

  public void Apply(PickupRevision revision, Pickup entity)
  {
    entity.BrandId = revision.BrandId;
    entity.Name = revision.Name;
    entity.SensingTechnologies = revision.SensingTechnologies?.ToArray();
    entity.MagneticCoilConstruction = revision.MagneticCoilConstruction;
    entity.PowerRequirement = revision.PowerRequirement;
    entity.Description = revision.Description;
  }

  public void Link(PickupRevision revision, Pickup entity) => revision.Pickup = entity;
}
