using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IGuitarService
{
  Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams parameters);
  Task<List<RelationshipOptionDto>> LookupAsync(EntityDirectoryParams parameters);
  Task<GuitarSpecificationOptionsDto> GetSpecificationOptionsAsync();
  Task<ServiceResult<GuitarDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<GuitarRevisionSnapshotDto>> CreateInitialRevisionAsync(GuitarCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<GuitarRevisionSnapshotDto>> CreateRevisionAsync(int id, GuitarCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<GuitarRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, GuitarCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId);
  Task<ServiceResult<GuitarRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
}
