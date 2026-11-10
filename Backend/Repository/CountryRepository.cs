using Backend.Data;
using Backend.DTOs;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class CountryRepository(DataContext context) : ICountryRepository
{
  public async Task<CountryExcerptDto?> GetByIdAsync(string id)
  {
    return await context.Countries
      .Where(c => c.Id == id)
      .Select(c => new CountryExcerptDto { Id = c.Id, Name = c.Name })
      .SingleOrDefaultAsync();
  }
}
