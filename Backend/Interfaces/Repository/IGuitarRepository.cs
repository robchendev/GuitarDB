using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface IGuitarRepository
{
  Task<GuitarDto?> GetByIdAsync(int id);
  Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams parameters);
  Task<List<RelationshipOptionDto>> LookupAsync(CatalogLookupParams parameters, int? userId = null);
  Task<GuitarSpecificationOptionsDto> GetSpecificationOptionsAsync();
  Task<bool> GuitarTypeExistsAsync(int id);
  Task<bool> GuitarBodyShapeExistsAsync(int id);
  Task<bool> GuitarBracingTypeExistsAsync(int id);
  Task<bool> MaterialsExistAsync(int[] ids);
  Task<bool> MaterialConstructionsExistAsync(int[] ids);
  Task<bool> MaterialGradesExistAsync(int[] ids);
  Task<bool> ExistsAsync(GuitarExistsParams parameters);
  Task<bool> DeleteAsync(int id);
  Task<GuitarRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, bool userIsModerator, int? userId = null);
}
