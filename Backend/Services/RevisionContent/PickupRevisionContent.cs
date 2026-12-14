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

public class PickupRevisionContent(DataContext context, IPickupRepository pickups)
  : IRevisionContent<Pickup, PickupRevision, PickupCreateRevisionDto>
{
  public string EntityType => "Pickup";

  public IQueryable<RevisionIdentity> Identities => context.PickupRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.PickupId,
    EntityType = "Pickup",
    EntityName = (r.Maker + " " + r.Name).Trim()
  });

  public int? GetEntityId(PickupRevision revision) => revision.PickupId;

  public Task<string?> ValidateAsync(PickupCreateRevisionDto input, Pickup? entity)
    => ValidateContentAsync(input.Maker, input.Name, input.Type, entity?.Id);

  public Task<string?> ValidateDraftAsync(PickupCreateRevisionDto input, Pickup? entity)
    => Task.FromResult<string?>(input.Type is { } type && !Enum.IsDefined(type) ? "Invalid pickup type." : null);

  public Task<string?> ValidateCommitAsync(PickupRevision revision)
    => ValidateContentAsync(revision.Maker, revision.Name, revision.Type, revision.PickupId);

  private async Task<string?> ValidateContentAsync(string maker, string name, PickupType? type, int? entityId)
  {
    if (string.IsNullOrWhiteSpace(maker)) return "Pickup maker is required.";
    if (string.IsNullOrWhiteSpace(name)) return "Pickup model is required.";
    if (type is not { } value || !Enum.IsDefined(value)) return "Select a pickup type.";
    if (await pickups.ExistsAsync(maker.Trim(), name.Trim(), entityId))
      return $"Pickup '{maker.Trim()} {name.Trim()}' already exists.";
    return null;
  }

  public bool HasChanges(Pickup entity, PickupCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(PickupRevision revision, PickupCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BasePickupEntity content, PickupCreateRevisionDto input)
    => content.Maker != input.Maker.Trim() || content.Name != input.Name.Trim() || content.Type != input.Type
      || RevisionText.NormalizeDescription(content.Description) != RevisionText.NormalizeDescription(input.Description);

  public PickupRevision CreateSnapshot(int metadataId, Pickup? entity, PickupCreateRevisionDto input)
  {
    var revision = new PickupRevision(metadataId) { PickupId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(PickupRevision revision, PickupCreateRevisionDto input)
  {
    revision.Maker = input.Maker.Trim();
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
    entity.Maker = revision.Maker;
    entity.Name = revision.Name;
    entity.Type = revision.Type;
    entity.Description = revision.Description;
  }

  public void Link(PickupRevision revision, Pickup entity) => revision.Pickup = entity;
}
