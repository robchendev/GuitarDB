using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class GuitaristService(
  IGuitaristRepository repository,
  DataContext context,
  IRevisionService revisions,
  IRevisionContent<Guitarist, GuitaristRevision, GuitaristCreateRevisionDto> content,
  ILogger<GuitaristService> logger
) : IGuitaristService
{
  public async Task<ServiceResult<PagedList<GuitaristDuplicateCandidateDto>>> GetDuplicateCandidatesAsync(
    int revisionId, EntityDirectoryParams parameters, RevisionActor actor)
  {
    if (!actor.IsModerator)
      return ServiceResult<PagedList<GuitaristDuplicateCandidateDto>>.Failure(403, "Only moderators can review duplicate candidates.");
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, true, actor.UserId);
    if (snapshot == null)
      return ServiceResult<PagedList<GuitaristDuplicateCandidateDto>>.Failure(404, "Revision not found.");
    if (snapshot.GuitaristId != null || snapshot.Status != "Pending" || snapshot.ParentRevisionId != null)
      return ServiceResult<PagedList<GuitaristDuplicateCandidateDto>>.Failure(400, "Duplicate review is available for pending initial proposals.");
    return ServiceResult<PagedList<GuitaristDuplicateCandidateDto>>.Success(200,
      await repository.GetDuplicateCandidatesAsync(snapshot.Name, revisionId, parameters));
  }

  public Task<PagedList<GuitaristSummaryDto>> GetAllAsync(GuitaristSearchParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<GuitaristDto>> GetByIdAsync(int id)
  {
    var entity = await repository.GetByIdAsync(id);
    return entity == null
      ? ServiceResult<GuitaristDto>.Failure(404, $"Guitarist with ID {id} not found")
      : ServiceResult<GuitaristDto>.Success(200, entity);
  }

  public Task<ServiceResult<object>> DeleteAsync(int id)
    => CatalogDeletion.DeleteAsync(context, logger, "Guitarist", id, repository.DeleteAsync);

  public async Task<ServiceResult<GuitaristRevisionSnapshotDto>> CreateInitialRevisionAsync(GuitaristCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, null, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitaristRevisionSnapshotDto>> CreateRevisionAsync(int id, GuitaristCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitaristRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, GuitaristCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitaristDto>> ApproveCreateRevisionAsync(int revisionId, uint rowVersion, RevisionActor actor)
    => await (await revisions.ApproveAsync(content, null, revisionId, rowVersion, actor))
      .LoadAsync(repository.GetByIdAsync);

  public async Task<ServiceResult<GuitaristDto>> ApproveUpdateRevisionAsync(int entityId, int revisionId, uint rowVersion, RevisionActor actor)
    => await (await revisions.ApproveAsync(content, entityId, revisionId, rowVersion, actor))
      .LoadAsync(repository.GetByIdAsync);

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId, RevisionActor actor)
  {
    var entity = await repository.GetByIdAsync(entityId);
    if (entity == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"Guitarist ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId, actor);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(entity.Name, page));
  }

  public Task<PagedList<RevisionMetadataExcerptDto>> GetNewRevisionExcerptsAsync(RevisionParams parameters, RevisionActor actor)
    => revisions.GetRevisionExcerptsAsync(content, parameters, null, actor);

  public async Task<ServiceResult<GuitaristRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, actor.IsModerator, actor.UserId);
    if (snapshot?.Status == "Pending" && snapshot.CreatedById == actor.UserId)
      snapshot.CanApproveOwnRevision = await revisions.CanApproveOwnRevisionAsync(content, revisionId, actor);
    return snapshot == null
      ? ServiceResult<GuitaristRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<GuitaristRevisionSnapshotDto>.Success(200, snapshot);
  }

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(
      revisionId1, revisionId2, entityId, content.EntityType,
      id => repository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId),
      snapshot => snapshot.GuitaristId,
      CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int entityId, GuitaristRevisionSnapshotDto oldRevision, GuitaristRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (!oldRevision.Dependencies.Select(d => (d.Field, d.RevisionId, d.IsPrimary, d.StartDate, d.EndDate))
      .SequenceEqual(newRevision.Dependencies.Select(d => (d.Field, d.RevisionId, d.IsPrimary, d.StartDate, d.EndDate))))
      diff.Changes["dependencies"] = new Change { Old = oldRevision.Dependencies, New = newRevision.Dependencies };
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    if (oldRevision.Country?.Id != newRevision.Country?.Id)
      diff.Changes["country"] = new Change { Old = oldRevision.Country, New = newRevision.Country };
    if (oldRevision.Gender != newRevision.Gender)
      diff.Changes["gender"] = new Change { Old = oldRevision.Gender, New = newRevision.Gender };
    if (!oldRevision.Websites.SequenceEqual(newRevision.Websites))
      diff.Changes["websites"] = new Change { Old = oldRevision.Websites, New = newRevision.Websites };
    if (!oldRevision.Platforms.Select(l => (l.Platform, l.Url)).SequenceEqual(newRevision.Platforms.Select(l => (l.Platform, l.Url))))
      diff.Changes["platforms"] = new Change { Old = oldRevision.Platforms, New = newRevision.Platforms };
    if (!oldRevision.Guitars.Select(g => (g.Id, g.IsPrimary, g.StartDate, g.EndDate)).SequenceEqual(newRevision.Guitars.Select(g => (g.Id, g.IsPrimary, g.StartDate, g.EndDate))))
      diff.Changes["guitars"] = new Change { Old = oldRevision.Guitars, New = newRevision.Guitars };
    if (!oldRevision.Brands.Select(b => (b.Id, b.StartDate, b.EndDate)).SequenceEqual(newRevision.Brands.Select(b => (b.Id, b.StartDate, b.EndDate))))
      diff.Changes["brands"] = new Change { Old = oldRevision.Brands, New = newRevision.Brands };
    if (!oldRevision.Luthiers.Select(l => (l.Id, l.StartDate, l.EndDate)).SequenceEqual(newRevision.Luthiers.Select(l => (l.Id, l.StartDate, l.EndDate))))
      diff.Changes["luthiers"] = new Change { Old = oldRevision.Luthiers, New = newRevision.Luthiers };
    return diff;
  }
}
