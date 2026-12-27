using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class BrandService(
  IBrandRepository repository,
  DataContext context,
  IRevisionService revisions,
  IRevisionContent<Brand, BrandRevision, BrandCreateRevisionDto> content,
  ILogger<BrandService> logger
) : IBrandService
{
  public Task<PagedList<BrandDto>> GetAllAsync(BrandSearchParams parameters)
    => repository.GetAllAsync(parameters);

  public Task<List<RelationshipOptionDto>> LookupAsync(EntityDirectoryParams parameters)
    => repository.LookupAsync(parameters);

  public async Task<ServiceResult<BrandDto>> GetByIdAsync(int id)
  {
    var entity = await repository.GetByIdAsync(id);
    return entity == null
      ? ServiceResult<BrandDto>.Failure(404, $"Brand with ID {id} not found")
      : ServiceResult<BrandDto>.Success(200, entity);
  }

  public Task<ServiceResult<object>> DeleteAsync(int id)
    => EntityDeletion.DeleteAsync(context, logger, "Brand", id, repository.DeleteAsync);

  public async Task<ServiceResult<BrandRevisionSnapshotDto>> CreateInitialRevisionAsync(BrandCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, null, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<BrandRevisionSnapshotDto>> CreateRevisionAsync(int id, BrandCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<BrandRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, BrandCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId)
  {
    var entity = await repository.GetByIdAsync(entityId);
    if (entity == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"Brand ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(entity.Name, page));
  }

  public async Task<ServiceResult<BrandRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor);
    return snapshot == null
      ? ServiceResult<BrandRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<BrandRevisionSnapshotDto>.Success(200, snapshot);
  }

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(
      revisionId1, revisionId2, entityId, content.EntityType,
      id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor),
      snapshot => snapshot.BrandId,
      CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int entityId, BrandRevisionSnapshotDto oldRevision, BrandRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    if (oldRevision.Country?.Id != newRevision.Country?.Id)
      diff.Changes["country"] = new Change { Old = oldRevision.Country, New = newRevision.Country };
    if (!oldRevision.Websites.SequenceEqual(newRevision.Websites))
      diff.Changes["websites"] = new Change { Old = oldRevision.Websites, New = newRevision.Websites };
    return diff;
  }
}
