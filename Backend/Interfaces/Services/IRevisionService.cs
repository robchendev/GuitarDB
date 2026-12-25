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
    IRevisionContent<TEntity, TRevision, TInput> content, int? entityId, TInput input, RevisionActor actor,
    CancellationToken ct = default)
    where TEntity : class, IRevisableEntity
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto;
  Task<ServiceResult<int>> EditAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int revisionId, TInput input, RevisionActor actor,
    CancellationToken ct = default)
    where TEntity : class, IRevisableEntity
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto;
  Task<PagedList<RevisionMetadataExcerptDto>> GetRevisionExcerptsAsync(
    IRevisionIdentitySource source, RevisionParams parameters, int entityId);
  Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetDraftsAsync(RevisionParams parameters, RevisionActor actor);
  Task<ServiceResult<int>> DiscardDraftAsync(int id, uint rowVersion, RevisionActor actor);
  Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetUserRevisionMetadatasAsync(
    int userId, UserRevisionParams parameters, RevisionActor actor);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetCommittedRevisionMetadatasAsync(
    RevisionParams parameters, int userId, RevisionActor actor);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetRecentChangesAsync(RevisionParams parameters, RevisionActor actor);
}
