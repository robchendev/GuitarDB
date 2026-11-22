using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IGuitaristService
{
  Task<ServiceResult<PagedList<GuitaristDuplicateCandidateDto>>> GetDuplicateCandidatesAsync(int revisionId, EntityDirectoryParams parameters, RevisionActor actor);
  Task<PagedList<GuitaristSummaryDto>> GetAllAsync(GuitaristSearchParams parameters);
  Task<ServiceResult<GuitaristDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<GuitaristRevisionSnapshotDto>> CreateInitialRevisionAsync(GuitaristCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<GuitaristRevisionSnapshotDto>> CreateRevisionAsync(int id, GuitaristCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<GuitaristRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, GuitaristCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId, RevisionActor actor);
  Task<PagedList<RevisionMetadataExcerptDto>> GetNewRevisionExcerptsAsync(RevisionParams parameters, RevisionActor actor);
  Task<ServiceResult<GuitaristRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
  Task<ServiceResult<GuitaristDto>> ApproveCreateRevisionAsync(int revisionId, uint rowVersion, RevisionActor actor);
  Task<ServiceResult<GuitaristDto>> ApproveUpdateRevisionAsync(int entityId, int revisionId, uint rowVersion, RevisionActor actor);
}
