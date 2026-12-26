using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface ITunerMachineHeadRepository
{
  Task<TunerMachineHeadDto?> GetByIdAsync(int id);
  Task<PagedList<TunerMachineHeadDto>> GetAllAsync(TunerMachineHeadSearchParams parameters);
  Task<bool> ExistsAsync(string name, int? brandId, int? excludeId);
  Task<bool> DeleteAsync(int id);
  Task<TunerMachineHeadRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null);
}
