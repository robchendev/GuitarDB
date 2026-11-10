using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface IGuitarRepository
{
  Task<GuitarDto?> GetByIdAsync(int id);
  Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams parameters);
  Task<bool> ExistsAsync(GuitarExistsParams parameters);
  Task<bool> ExistsByIdAsync(int id);
  Task<bool> DeleteAsync(int id);
  Task<GuitarRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, bool userIsModerator, int? userId = null);
}
