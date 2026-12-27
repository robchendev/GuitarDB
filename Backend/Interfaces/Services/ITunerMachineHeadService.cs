using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface ITunerMachineHeadService
{
  Task<PagedList<TunerMachineHeadDto>> GetAllAsync(TunerMachineHeadSearchParams parameters);
  Task<ServiceResult<TunerMachineHeadDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<TunerMachineHeadRevisionSnapshotDto>> CreateRevisionAsync(int? id, TunerMachineHeadCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<TunerMachineHeadRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, TunerMachineHeadCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId);
  Task<ServiceResult<TunerMachineHeadRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
}
