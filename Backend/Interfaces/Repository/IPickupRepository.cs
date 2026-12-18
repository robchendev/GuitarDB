using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface IPickupRepository
{
  Task<PickupDto?> GetByIdAsync(int id);
  Task<PagedList<PickupDto>> GetAllAsync(EntityDirectoryParams parameters);
  Task<bool> ExistsAsync(string name, int? brandId, int? excludeId);
  Task<bool> AllExistAsync(IReadOnlyCollection<int> ids);
  Task<bool> DeleteAsync(int id);
  Task<PickupRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null);
}
