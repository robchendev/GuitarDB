using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class MaterialRepository(DataContext context)
{
  public Task<PagedList<MaterialDto>> GetAllAsync(EntityDirectoryParams parameters)
  {
    var query = context.Materials.AsQueryable();
    if (parameters.Id is int id)
      query = query.Where(m => m.Id == id);
    if (parameters.Name?.Trim() is { Length: > 0 } name)
    {
      var escaped = name.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
      query = query.Where(m => EF.Functions.ILike(m.Name, $"%{escaped}%", "\\"));
    }

    return PagedList<MaterialDto>.CreateAsync(query.OrderBy(m => m.Name).ThenBy(m => m.Id)
      .Select(m => new MaterialDto { Id = m.Id, Name = m.Name, Description = m.Description }),
      parameters.Page, parameters.PageSize);
  }

  public Task<MaterialDto?> GetByIdAsync(int id)
    => context.Materials.Where(m => m.Id == id).Select(m => new MaterialDto
    {
      Id = m.Id,
      Name = m.Name,
      Description = m.Description
    }).SingleOrDefaultAsync();

  public async Task<bool> NameExistsAsync(string name, int? excludingId)
  {
    var names = await context.Materials.Where(m => m.Id != excludingId).Select(m => m.Name).ToListAsync();
    return names.Any(existing => string.Equals(existing.Trim(), name, StringComparison.OrdinalIgnoreCase));
  }

  public async Task<bool> DeleteAsync(int id)
    => await context.Materials.Where(m => m.Id == id).ExecuteDeleteAsync() > 0;
}
