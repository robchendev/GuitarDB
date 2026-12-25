using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class StringSetService(
  IStringSetRepository repository,
  DataContext context,
  IRevisionService revisions,
  IRevisionContent<StringSet, StringSetRevision, StringSetCreateRevisionDto> content,
  ILogger<StringSetService> logger
) : IStringSetService
{
  public Task<PagedList<StringSetDto>> GetAllAsync(EntityDirectoryParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<StringSetDto>> GetByIdAsync(int id)
  {
    var stringSet = await repository.GetByIdAsync(id);
    return stringSet == null
      ? ServiceResult<StringSetDto>.Failure(404, $"String set with ID {id} not found")
      : ServiceResult<StringSetDto>.Success(200, stringSet);
  }

  public Task<ServiceResult<object>> DeleteAsync(int id)
    => EntityDeletion.DeleteAsync(context, logger, "String set", id, repository.DeleteAsync);

  public async Task<ServiceResult<StringSetRevisionSnapshotDto>> CreateRevisionAsync(int? id, StringSetCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<StringSetRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, StringSetCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId)
  {
    var stringSet = await repository.GetByIdAsync(entityId);
    if (stringSet == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"String set ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory($"{stringSet.Brand?.Name} {stringSet.Name}".Trim(), page));
  }

  public async Task<ServiceResult<StringSetRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor);
    return snapshot == null
      ? ServiceResult<StringSetRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<StringSetRevisionSnapshotDto>.Success(200, snapshot);
  }

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(
      revisionId1, revisionId2, entityId, content.EntityType,
      id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor), snapshot => snapshot.StringSetId, CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int entityId, StringSetRevisionSnapshotDto oldRevision, StringSetRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Brand?.Id != newRevision.Brand?.Id)
      diff.Changes["brand"] = new Change { Old = oldRevision.Brand, New = newRevision.Brand };
    if (oldRevision.WrapMaterial != newRevision.WrapMaterial)
      diff.Changes["wrapMaterial"] = new Change { Old = oldRevision.WrapMaterial, New = newRevision.WrapMaterial };
    if (oldRevision.Gauge != newRevision.Gauge)
      diff.Changes["gauge"] = new Change { Old = oldRevision.Gauge, New = newRevision.Gauge };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    return diff;
  }
}
