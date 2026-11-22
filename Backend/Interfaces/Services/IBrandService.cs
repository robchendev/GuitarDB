using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IBrandService
{
  Task<PagedList<BrandDto>> GetAllAsync(BrandSearchParams parameters);
  Task<List<RelationshipOptionDto>> LookupAsync(CatalogLookupParams parameters, int? userId = null);
  Task<ServiceResult<BrandDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<BrandRevisionSnapshotDto>> CreateInitialRevisionAsync(BrandCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<BrandRevisionSnapshotDto>> CreateRevisionAsync(int id, BrandCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<BrandRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, BrandCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId, RevisionActor actor);
  Task<PagedList<RevisionMetadataExcerptDto>> GetNewRevisionExcerptsAsync(RevisionParams parameters, RevisionActor actor);
  Task<ServiceResult<BrandRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
  Task<ServiceResult<BrandDto>> ApproveCreateRevisionAsync(int revisionId, uint rowVersion, RevisionActor actor);
  Task<ServiceResult<BrandDto>> ApproveUpdateRevisionAsync(int entityId, int revisionId, uint rowVersion, RevisionActor actor);
}
