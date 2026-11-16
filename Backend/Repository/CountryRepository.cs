using Backend.Data;
using Backend.DTOs;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class CountryRepository(DataContext context) : ICountryRepository
{
  public Task<List<CountryExcerptDto>> GetAllAsync()
    => context.Countries
      .OrderBy(c => c.Name)
      .ThenBy(c => c.Id)
      .Select(c => new CountryExcerptDto { Id = c.Id, Name = c.Name })
      .ToListAsync();

  public async Task<CountryExcerptDto?> GetByIdAsync(string id)
  {
    return await context.Countries
      .Where(c => c.Id == id)
      .Select(c => new CountryExcerptDto { Id = c.Id, Name = c.Name })
      .SingleOrDefaultAsync();
  }
}
