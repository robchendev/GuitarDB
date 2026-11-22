using Backend.Data;
using Backend.DTOs;
using Backend.Entities.Abstract;
using Backend.Entities.Catalog;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class MaterialCatalogRepository(DataContext context) : IMaterialCatalogRepository
{
  public async Task<bool> DeleteMaterialAsync(int id)
    => await context.Materials.Where(m => m.Id == id).ExecuteDeleteAsync() > 0;

  public async Task<bool> NameExistsAsync(MaterialCatalogType type, string name, int? excludingId)
  {
    var query = type switch
    {
      MaterialCatalogType.Materials => context.Materials.Select(m => new CatalogExcerptDto { Id = m.Id, Name = m.Name }),
      MaterialCatalogType.MaterialConstructions => context.MaterialConstructions.Select(m => new CatalogExcerptDto { Id = m.Id, Name = m.Name }),
      MaterialCatalogType.MaterialGrades => context.MaterialGrades.Select(m => new CatalogExcerptDto { Id = m.Id, Name = m.Name }),
      _ => throw new ArgumentOutOfRangeException(nameof(type))
    };
    var names = await query.Where(m => m.Id != excludingId).Select(m => m.Name).ToListAsync();
    return names.Any(existing => string.Equals(existing.Trim(), name, StringComparison.OrdinalIgnoreCase));
  }

  public async Task<CatalogExcerptDto?> SaveAsync(MaterialCatalogType type, string name, int? id)
  {
    if (id is int existingId)
    {
      var updated = type switch
      {
        MaterialCatalogType.Materials => await context.Materials.Where(m => m.Id == existingId)
          .ExecuteUpdateAsync(setters => setters.SetProperty(m => m.Name, name)),
        MaterialCatalogType.MaterialConstructions => await context.MaterialConstructions.Where(m => m.Id == existingId)
          .ExecuteUpdateAsync(setters => setters.SetProperty(m => m.Name, name)),
        MaterialCatalogType.MaterialGrades => await context.MaterialGrades.Where(m => m.Id == existingId)
          .ExecuteUpdateAsync(setters => setters.SetProperty(m => m.Name, name)),
        _ => throw new ArgumentOutOfRangeException(nameof(type))
      };
      return updated == 0 ? null : new CatalogExcerptDto { Id = existingId, Name = name };
    }

    BaseEntity entity = type switch
    {
      MaterialCatalogType.Materials => new Material { Name = name },
      MaterialCatalogType.MaterialConstructions => new MaterialConstruction { Name = name },
      MaterialCatalogType.MaterialGrades => new MaterialGrade { Name = name },
      _ => throw new ArgumentOutOfRangeException(nameof(type))
    };
    context.Add(entity);
    await context.SaveChangesAsync();
    return new CatalogExcerptDto { Id = entity.Id, Name = name };
  }
}
