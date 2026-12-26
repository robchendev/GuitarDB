using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class TunerMachineHeadService(
  ITunerMachineHeadRepository repository,
  DataContext context,
  IRevisionService revisions,
  IRevisionContent<TunerMachineHead, TunerMachineHeadRevision, TunerMachineHeadCreateRevisionDto> content,
  ILogger<TunerMachineHeadService> logger
) : ITunerMachineHeadService
{
  public Task<PagedList<TunerMachineHeadDto>> GetAllAsync(TunerMachineHeadSearchParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<TunerMachineHeadDto>> GetByIdAsync(int id)
  {
    var tuner = await repository.GetByIdAsync(id);
    return tuner == null
      ? ServiceResult<TunerMachineHeadDto>.Failure(404, $"Tuner machine head with ID {id} not found")
      : ServiceResult<TunerMachineHeadDto>.Success(200, tuner);
  }

  public Task<ServiceResult<object>> DeleteAsync(int id)
    => EntityDeletion.DeleteAsync(context, logger, "Tuner machine head", id, repository.DeleteAsync);

  public async Task<ServiceResult<TunerMachineHeadRevisionSnapshotDto>> CreateRevisionAsync(int? id, TunerMachineHeadCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<TunerMachineHeadRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, TunerMachineHeadCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId)
  {
    var tuner = await repository.GetByIdAsync(entityId);
    if (tuner == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"Tuner machine head ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory($"{tuner.Brand?.Name} {tuner.Name}".Trim(), page));
  }

  public async Task<ServiceResult<TunerMachineHeadRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor);
    return snapshot == null
      ? ServiceResult<TunerMachineHeadRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<TunerMachineHeadRevisionSnapshotDto>.Success(200, snapshot);
  }

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(
      revisionId1, revisionId2, entityId, content.EntityType,
      id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor), snapshot => snapshot.TunerMachineHeadId, CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int entityId, TunerMachineHeadRevisionSnapshotDto oldRevision, TunerMachineHeadRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Brand?.Id != newRevision.Brand?.Id)
      diff.Changes["brand"] = new Change { Old = oldRevision.Brand, New = newRevision.Brand };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    return diff;
  }
}
