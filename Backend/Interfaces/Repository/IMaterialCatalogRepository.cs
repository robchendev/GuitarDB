using Backend.DTOs;
using Backend.Enums;

namespace Backend.Interfaces.Repository;

public interface IMaterialCatalogRepository
{
  Task<bool> NameExistsAsync(MaterialCatalogType type, string name, int? excludingId);
  Task<CatalogExcerptDto?> SaveAsync(MaterialCatalogType type, string name, int? id);
  Task<bool> DeleteMaterialAsync(int id);
}
