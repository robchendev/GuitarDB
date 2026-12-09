using Backend.Common;
using Backend.Common.Interfaces;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.DTOs.Abstract;
using Backend.Entities.Abstract;

namespace Backend.Interfaces.Services;

public interface IRevisionService
{
  Task<ServiceResult<int>> SubmitAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int? entityId, TInput input, RevisionActor actor)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto;

  Task<ServiceResult<int>> EditAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int revisionId, TInput input, RevisionActor actor)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto;

  Task<ServiceResult<int>> ApproveAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int? entityId, int revisionId, uint rowVersion, RevisionActor actor)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto;

  Task<bool> CanApproveOwnRevisionAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int revisionId, RevisionActor actor)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto;

  Task<ServiceResult<int>> RejectAsync(int revisionId, uint rowVersion, RevisionActor actor);
  Task<PagedList<RevisionMetadataExcerptDto>> GetRevisionExcerptsAsync(
    IRevisionIdentitySource source, RevisionParams parameters, int? entityId, RevisionActor actor);
  Task<ServiceResult<RevisionMetadataDto>> GetRevisionMetadataAsync(int id, RevisionActor actor);
  Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetDraftsAsync(RevisionParams parameters, RevisionActor actor);
  Task<ServiceResult<int>> DiscardDraftAsync(int id, uint rowVersion, RevisionActor actor);
  Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetUserRevisionMetadatasAsync(
    int userId, UserRevisionParams parameters, RevisionActor actor);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetPendingRevisionMetadatasAsync(PendingRevisionParams parameters);
  Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetApprovedRevisionMetadatasAsync(
    RevisionParams parameters, RevisionActor actor);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetCommittedRevisionMetadatasAsync(RevisionParams parameters, int userId);
}
