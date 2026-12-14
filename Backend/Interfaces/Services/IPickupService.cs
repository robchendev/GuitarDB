using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IPickupService
{
  Task<PagedList<PickupDto>> GetAllAsync(EntityDirectoryParams parameters);
  Task<ServiceResult<PickupDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<PickupRevisionSnapshotDto>> CreateRevisionAsync(int? id, PickupCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<PickupRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, PickupCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId);
  Task<ServiceResult<PickupRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
}
