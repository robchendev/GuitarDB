using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IGuitaristService
{
  Task<PagedList<GuitaristSummaryDto>> GetAllAsync(GuitaristSearchParams parameters);
  Task<ServiceResult<GuitaristDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<GuitaristRevisionSnapshotDto>> CreateInitialRevisionAsync(GuitaristCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<GuitaristRevisionSnapshotDto>> CreateRevisionAsync(int id, GuitaristCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<GuitaristRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, GuitaristCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId);
  Task<ServiceResult<GuitaristRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
}
