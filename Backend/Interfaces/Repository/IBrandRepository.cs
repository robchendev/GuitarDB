using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface IBrandRepository
{
  Task<BrandDto?> GetByIdAsync(int id);
  Task<PagedList<BrandDto>> GetAllAsync(BrandSearchParams parameters);
  Task<List<RelationshipOptionDto>> LookupAsync(CatalogLookupParams parameters, int? userId = null);
  Task<bool> ExistsAsync(BrandExistsParams parameters);
  Task<bool> ExistsByIdAsync(int id);
  Task<bool> DeleteAsync(int id);
  Task<BrandRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, bool userIsModerator, int? userId = null);
}
