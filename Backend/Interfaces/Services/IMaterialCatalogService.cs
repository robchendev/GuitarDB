using Backend.Common;
using Backend.DTOs;
using Backend.Enums;

namespace Backend.Interfaces.Services;

public interface IMaterialCatalogService
{
  Task<ServiceResult<CatalogExcerptDto>> SaveAsync(MaterialCatalogType type, MaterialCatalogInput input, int? id = null);
  Task<ServiceResult<int>> DeleteMaterialAsync(int id);
}
