using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class LuthierService(
  ILuthierRepository repository,
  DataContext context,
  IRevisionService revisions,
  IRevisionContent<Luthier, LuthierRevision, LuthierCreateRevisionDto> content,
  ILogger<LuthierService> logger
) : ILuthierService
{
  public Task<PagedList<LuthierDto>> GetAllAsync(LuthierSearchParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<LuthierDto>> GetByIdAsync(int id)
  {
    var entity = await repository.GetByIdAsync(id);
    return entity == null
      ? ServiceResult<LuthierDto>.Failure(404, $"Luthier with ID {id} not found")
      : ServiceResult<LuthierDto>.Success(200, entity);
  }

  public Task<ServiceResult<object>> DeleteAsync(int id)
    => CatalogDeletion.DeleteAsync(context, logger, "Luthier", id, repository.DeleteAsync);

  public async Task<ServiceResult<LuthierRevisionSnapshotDto>> CreateInitialRevisionAsync(LuthierCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, null, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<LuthierRevisionSnapshotDto>> CreateRevisionAsync(int id, LuthierCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<LuthierRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, LuthierCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<LuthierDto>> ApproveCreateRevisionAsync(int revisionId, uint rowVersion, RevisionActor actor)
    => await (await revisions.ApproveAsync(content, null, revisionId, rowVersion, actor))
      .LoadAsync(repository.GetByIdAsync);

  public async Task<ServiceResult<LuthierDto>> ApproveUpdateRevisionAsync(int entityId, int revisionId, uint rowVersion, RevisionActor actor)
    => await (await revisions.ApproveAsync(content, entityId, revisionId, rowVersion, actor))
      .LoadAsync(repository.GetByIdAsync);

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId, RevisionActor actor)
  {
    var entity = await repository.GetByIdAsync(entityId);
    if (entity == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"Luthier ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId, actor);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(entity.Name, page));
  }

  public Task<PagedList<RevisionMetadataExcerptDto>> GetNewRevisionExcerptsAsync(RevisionParams parameters, RevisionActor actor)
    => revisions.GetRevisionExcerptsAsync(content, parameters, null, actor);

  public async Task<ServiceResult<LuthierRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, actor.IsModerator, actor.UserId);
    return snapshot == null
      ? ServiceResult<LuthierRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<LuthierRevisionSnapshotDto>.Success(200, snapshot);
  }

  public async Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
  {
    if (revisionId1 == revisionId2)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId1}' cannot be compared with itself");
    var first = await repository.GetRevisionSnapshotAsync(revisionId1, actor.IsModerator, actor.UserId);
    if (first == null || first.LuthierId != entityId)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId1}' not found for Luthier ID '{entityId}' or user has no access.");
    var second = await repository.GetRevisionSnapshotAsync(revisionId2, actor.IsModerator, actor.UserId);
    if (second == null || second.LuthierId != entityId)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId2}' not found for Luthier ID '{entityId}' or user has no access.");
    return ServiceResult<RevisionDiffDto>.Success(200, first.CreatedAt <= second.CreatedAt
      ? CalculateDiff(entityId, first, second) : CalculateDiff(entityId, second, first));
  }

  private static RevisionDiffDto CalculateDiff(int entityId, LuthierRevisionSnapshotDto oldRevision, LuthierRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    if (oldRevision.Country?.Id != newRevision.Country?.Id)
      diff.Changes["country"] = new Change { Old = oldRevision.Country, New = newRevision.Country };
    return diff;
  }
}
