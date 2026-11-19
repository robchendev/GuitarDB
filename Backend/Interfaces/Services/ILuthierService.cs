using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface ILuthierService
{
  Task<PagedList<LuthierDto>> GetAllAsync(LuthierSearchParams parameters);
  Task<List<RelationshipOptionDto>> LookupAsync(LuthierSearchParams parameters, int? userId = null);
  Task<ServiceResult<LuthierDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<LuthierRevisionSnapshotDto>> CreateInitialRevisionAsync(LuthierCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<LuthierRevisionSnapshotDto>> CreateRevisionAsync(int id, LuthierCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<LuthierRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, LuthierCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId, RevisionActor actor);
  Task<PagedList<RevisionMetadataExcerptDto>> GetNewRevisionExcerptsAsync(RevisionParams parameters, RevisionActor actor);
  Task<ServiceResult<LuthierRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
  Task<ServiceResult<LuthierDto>> ApproveCreateRevisionAsync(int revisionId, uint rowVersion, RevisionActor actor);
  Task<ServiceResult<LuthierDto>> ApproveUpdateRevisionAsync(int entityId, int revisionId, uint rowVersion, RevisionActor actor);
}
