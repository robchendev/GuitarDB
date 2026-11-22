using System.Data;
using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class MaterialCatalogService(DataContext context, IMaterialCatalogRepository repository,
  ILogger<MaterialCatalogService> logger) : IMaterialCatalogService
{
  public async Task<ServiceResult<CatalogExcerptDto>> SaveAsync(MaterialCatalogType type, MaterialCatalogInput input, int? id = null)
  {
    if (!Enum.IsDefined(type))
      return ServiceResult<CatalogExcerptDto>.Failure(400, "Choose Materials, MaterialConstructions or MaterialGrades.");
    if (id is <= 0)
      return ServiceResult<CatalogExcerptDto>.Failure(400, "Choose an existing lookup ID.");
    var name = input.Name?.Trim();
    if (string.IsNullOrEmpty(name) || name.Length > 100 || name.Any(char.IsControl))
      return ServiceResult<CatalogExcerptDto>.Failure(400, "Name must contain 1 to 100 characters without control characters.");

    try
    {
      // The name read and write must share a serializable transaction to prevent duplicate concurrent writes.
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      if (await repository.NameExistsAsync(type, name, id))
        return ServiceResult<CatalogExcerptDto>.Failure(409, "A lookup with this name already exists in this catalog.");
      var saved = await repository.SaveAsync(type, name, id);
      if (saved == null)
        return ServiceResult<CatalogExcerptDto>.Failure(404, "Lookup not found.");
      await transaction.CommitAsync();
      return ServiceResult<CatalogExcerptDto>.Success(id == null ? 201 : 200, saved);
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Material catalog {CatalogType} changed concurrently.", type);
      return ServiceResult<CatalogExcerptDto>.Failure(409, "The material catalog changed. Refresh options before trying again.");
    }
  }
}
