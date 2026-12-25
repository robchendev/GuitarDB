using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class PickupService(
  IPickupRepository repository,
  DataContext context,
  IRevisionService revisions,
  IRevisionContent<Pickup, PickupRevision, PickupCreateRevisionDto> content,
  ILogger<PickupService> logger
) : IPickupService
{
  public Task<PagedList<PickupDto>> GetAllAsync(EntityDirectoryParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<PickupDto>> GetByIdAsync(int id)
  {
    var pickup = await repository.GetByIdAsync(id);
    return pickup == null
      ? ServiceResult<PickupDto>.Failure(404, $"Pickup with ID {id} not found")
      : ServiceResult<PickupDto>.Success(200, pickup);
  }

  public Task<ServiceResult<object>> DeleteAsync(int id)
    => EntityDeletion.DeleteAsync(context, logger, "Pickup", id, repository.DeleteAsync);

  public async Task<ServiceResult<PickupRevisionSnapshotDto>> CreateRevisionAsync(int? id, PickupCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<PickupRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, PickupCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId)
  {
    var pickup = await repository.GetByIdAsync(entityId);
    if (pickup == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"Pickup ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory($"{pickup.Brand?.Name} {pickup.Name}".Trim(), page));
  }

  public async Task<ServiceResult<PickupRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor);
    return snapshot == null
      ? ServiceResult<PickupRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<PickupRevisionSnapshotDto>.Success(200, snapshot);
  }

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(
      revisionId1, revisionId2, entityId, content.EntityType,
      id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor), snapshot => snapshot.PickupId, CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int entityId, PickupRevisionSnapshotDto oldRevision, PickupRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Brand?.Id != newRevision.Brand?.Id || oldRevision.Brand?.Name != newRevision.Brand?.Name)
      diff.Changes["brand"] = new Change { Old = oldRevision.Brand, New = newRevision.Brand };
    if (oldRevision.SensingTechnologies is null
      ? newRevision.SensingTechnologies is not null
      : newRevision.SensingTechnologies is null || !oldRevision.SensingTechnologies.SequenceEqual(newRevision.SensingTechnologies))
      diff.Changes["sensingTechnologies"] = new Change { Old = oldRevision.SensingTechnologies, New = newRevision.SensingTechnologies };
    if (oldRevision.MagneticCoilConstruction != newRevision.MagneticCoilConstruction)
      diff.Changes["magneticCoilConstruction"] = new Change { Old = oldRevision.MagneticCoilConstruction, New = newRevision.MagneticCoilConstruction };
    if (oldRevision.PowerRequirement != newRevision.PowerRequirement)
      diff.Changes["powerRequirement"] = new Change { Old = oldRevision.PowerRequirement, New = newRevision.PowerRequirement };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    return diff;
  }
}
