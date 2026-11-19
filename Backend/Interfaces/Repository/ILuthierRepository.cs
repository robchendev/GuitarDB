using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface ILuthierRepository
{
  Task<LuthierDto?> GetByIdAsync(int id);
  Task<PagedList<LuthierDto>> GetAllAsync(LuthierSearchParams parameters);
  Task<List<RelationshipOptionDto>> LookupAsync(LuthierSearchParams parameters, int? userId = null);
  Task<bool> ExistsAsync(LuthierExistsParams parameters);
  Task<bool> ExistsByIdAsync(int id);
  Task<bool> DeleteAsync(int id);
  Task<LuthierRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, bool userIsModerator, int? userId = null);
}
