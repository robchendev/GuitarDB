using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

public class GuitarService(
  IUnitOfWork unitOfWork,
  IRevisionService revisions,
  IRevisionContent<Guitar, GuitarRevision, GuitarCreateRevisionDto> content,
  ILogger<GuitarService> logger
) : IGuitarService
{
  public Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams parameters)
    => unitOfWork.GuitarRepository.GetAllAsync(parameters);

  public async Task<ServiceResult<GuitarDto>> GetByIdAsync(int id)
  {
    var entity = await unitOfWork.GuitarRepository.GetByIdAsync(id);
    return entity == null
      ? ServiceResult<GuitarDto>.Failure(404, $"Guitar with ID {id} not found")
      : ServiceResult<GuitarDto>.Success(200, entity);
  }

  public async Task<ServiceResult<object>> DeleteAsync(int id)
  {
    if (!await unitOfWork.GuitarRepository.DeleteAsync(id))
      return ServiceResult<object>.Failure(400, $"Guitar ID '{id}' does not exist");
    try
    {
      if (!await unitOfWork.SaveAllAsync())
        return ServiceResult<object>.Failure(500, "Could not delete Guitar (other entities may reference it)");
    }
    catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation })
    {
      logger.LogWarning(ex, "Guitar {Id} could not be deleted because it is referenced.", id);
      return ServiceResult<object>.Failure(500, "Could not delete Guitar (other entities may reference it)");
    }
    return ServiceResult<object>.Success(200, null);
  }

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> CreateInitialRevisionAsync(GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, null, input, actor))
      .LoadAsync(id => unitOfWork.GuitarRepository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> CreateRevisionAsync(int id, GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => unitOfWork.GuitarRepository.GetRevisionSnapshotAsync(revisionId, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => unitOfWork.GuitarRepository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitarDto>> ApproveCreateRevisionAsync(int revisionId, uint rowVersion, RevisionActor actor)
    => await (await revisions.ApproveAsync(content, null, revisionId, rowVersion, actor))
      .LoadAsync(unitOfWork.GuitarRepository.GetByIdAsync);

  public async Task<ServiceResult<GuitarDto>> ApproveUpdateRevisionAsync(int entityId, int revisionId, uint rowVersion, RevisionActor actor)
    => await (await revisions.ApproveAsync(content, entityId, revisionId, rowVersion, actor))
      .LoadAsync(unitOfWork.GuitarRepository.GetByIdAsync);

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId, RevisionActor actor)
  {
    var entity = await unitOfWork.GuitarRepository.GetByIdAsync(entityId);
    if (entity == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"Guitar ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId, actor);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(entity.Name, page));
  }

  public Task<PagedList<RevisionMetadataExcerptDto>> GetNewRevisionExcerptsAsync(RevisionParams parameters, RevisionActor actor)
    => revisions.GetRevisionExcerptsAsync(content, parameters, null, actor);

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await unitOfWork.GuitarRepository.GetRevisionSnapshotAsync(revisionId, actor.IsModerator, actor.UserId);
    return snapshot == null
      ? ServiceResult<GuitarRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<GuitarRevisionSnapshotDto>.Success(200, snapshot);
  }

  public async Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
  {
    if (revisionId1 == revisionId2)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId1}' cannot be compared with itself");
    var first = await unitOfWork.GuitarRepository.GetRevisionSnapshotAsync(revisionId1, actor.IsModerator, actor.UserId);
    if (first == null || first.GuitarId != entityId)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId1}' not found for Guitar ID '{entityId}' or user has no access.");
    var second = await unitOfWork.GuitarRepository.GetRevisionSnapshotAsync(revisionId2, actor.IsModerator, actor.UserId);
    if (second == null || second.GuitarId != entityId)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId2}' not found for Guitar ID '{entityId}' or user has no access.");
    return ServiceResult<RevisionDiffDto>.Success(200, first.CreatedAt <= second.CreatedAt
      ? CalculateDiff(entityId, first, second) : CalculateDiff(entityId, second, first));
  }

  private static RevisionDiffDto CalculateDiff(int entityId, GuitarRevisionSnapshotDto oldRevision, GuitarRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    if (oldRevision.Country?.Id != newRevision.Country?.Id)
      diff.Changes["country"] = new Change { Old = oldRevision.Country, New = newRevision.Country };
    if (oldRevision.Luthier?.Id != newRevision.Luthier?.Id)
      diff.Changes["luthier"] = new Change { Old = oldRevision.Luthier, New = newRevision.Luthier };
    return diff;
  }
}
