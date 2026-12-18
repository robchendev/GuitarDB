using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface IStringSetRepository
{
  Task<StringSetDto?> GetByIdAsync(int id);
  Task<PagedList<StringSetDto>> GetAllAsync(EntityDirectoryParams parameters);
  Task<bool> ExistsAsync(int? brandId, string name, int? excludeId);
  Task<bool> DeleteAsync(int id);
  Task<StringSetRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null);
}
