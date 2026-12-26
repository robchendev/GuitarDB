using Backend.Data;
using Backend.DTOs;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class CountryRepository(DataContext context) : ICountryRepository
{
  public Task<List<CountryExcerptDto>> GetAllAsync(string? name, string? id)
  {
    var query = context.Countries.AsQueryable();
    if (id?.Trim() is { Length: > 0 } code)
      query = query.Where(c => c.Id.ToUpper() == code.ToUpperInvariant());
    if (name?.Trim() is { Length: > 0 } search)
    {
      var escaped = search.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
      query = query.Where(c => EF.Functions.ILike(c.Name, $"%{escaped}%", "\\"));
    }
    return query
      .OrderBy(c => c.Name)
      .ThenBy(c => c.Id)
      .Select(c => new CountryExcerptDto { Id = c.Id, Name = c.Name })
      .ToListAsync();
  }

  public async Task<CountryExcerptDto?> GetByIdAsync(string id)
  {
    return await context.Countries
      .Where(c => c.Id == id)
      .Select(c => new CountryExcerptDto { Id = c.Id, Name = c.Name })
      .SingleOrDefaultAsync();
  }
}
