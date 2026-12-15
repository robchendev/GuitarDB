using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IBrandService
{
  Task<PagedList<BrandDto>> GetAllAsync(BrandSearchParams parameters);
  Task<List<RelationshipOptionDto>> LookupAsync(EntityDirectoryParams parameters);
  Task<ServiceResult<BrandDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<BrandRevisionSnapshotDto>> CreateInitialRevisionAsync(BrandCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<BrandRevisionSnapshotDto>> CreateRevisionAsync(int id, BrandCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<BrandRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, BrandCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId);
  Task<ServiceResult<BrandRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
}
