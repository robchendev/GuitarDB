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
    EntityName = ((r.LegacyMaker ?? (r.Brand == null ? "" : r.Brand.Name)) + " " + r.Name).Trim()
  });

  public int? GetEntityId(PickupRevision revision) => revision.PickupId;

  public Task<string?> ValidateAsync(PickupCreateRevisionDto input, Pickup? entity)
    => ValidateAsync(input, entity, false);

  public Task<string?> ValidateAsync(PickupCreateRevisionDto input, Pickup? entity, bool isHistoricalRevision)
    => ValidateContentAsync(input.Name, input.BrandId, input.Type, entity?.Id, isHistoricalRevision);

  public async Task<string?> ValidateDraftAsync(PickupCreateRevisionDto input, Pickup? entity)
    => input.Type is { } type && !Enum.IsDefined(type) ? "Invalid pickup type." : await ValidateBrandAsync(input.BrandId);

  public Task<string?> ValidateCommitAsync(PickupRevision revision)
    => ValidateContentAsync(revision.Name, revision.BrandId, revision.Type, revision.PickupId);

  private async Task<string?> ValidateContentAsync(
    string name, int? brandId, PickupType? type, int? entityId, bool isHistoricalRevision = false)
  {
    if (string.IsNullOrWhiteSpace(name)) return "Pickup model is required.";
    if (type is { } value && !Enum.IsDefined(value)) return "Invalid pickup type.";
    return await ValidateBrandAsync(brandId)
      ?? (!isHistoricalRevision && await pickups.ExistsAsync(name.Trim(), brandId, entityId)
        ? $"Pickup '{name.Trim()}' already exists for this brand." : null);
  }

  private async Task<string?> ValidateBrandAsync(int? brandId)
    => brandId is int id && !await brands.ExistsByIdAsync(id) ? $"Brand ID {id} does not exist." : null;

  public bool HasChanges(Pickup entity, PickupCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(PickupRevision revision, PickupCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BasePickupEntity content, PickupCreateRevisionDto input)
    => content.BrandId != input.BrandId || content.Name != input.Name.Trim() || content.Type != input.Type
      || RevisionText.NormalizeDescription(content.Description) != RevisionText.NormalizeDescription(input.Description);

  public PickupRevision CreateSnapshot(int metadataId, Pickup? entity, PickupCreateRevisionDto input)
  {
    var revision = new PickupRevision(metadataId) { PickupId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(PickupRevision revision, PickupCreateRevisionDto input)
  {
    if (revision.BrandId != input.BrandId) revision.LegacyMaker = null;
    revision.BrandId = input.BrandId;
    revision.Name = input.Name.Trim();
    revision.Type = input.Type;
    revision.Description = RevisionText.NormalizeDescription(input.Description);
  }

  public Pickup CreateEntity(PickupRevision revision)
  {
    var pickup = new Pickup();
    Apply(revision, pickup);
    return pickup;
  }

  public void Apply(PickupRevision revision, Pickup entity)
  {
    if (entity.BrandId != revision.BrandId) entity.LegacyMaker = null;
    entity.BrandId = revision.BrandId;
    entity.Name = revision.Name;
    entity.Type = revision.Type;
    entity.Description = revision.Description;
  }

  public void Link(PickupRevision revision, Pickup entity) => revision.Pickup = entity;
}
