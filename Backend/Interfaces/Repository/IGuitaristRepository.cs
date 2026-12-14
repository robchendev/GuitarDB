using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface IGuitaristRepository
{
  Task<GuitaristDto?> GetByIdAsync(int id);
  Task<PagedList<GuitaristSummaryDto>> GetAllAsync(GuitaristSearchParams parameters);
  Task<bool> DeleteAsync(int id);
  Task<GuitaristRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null);
}
