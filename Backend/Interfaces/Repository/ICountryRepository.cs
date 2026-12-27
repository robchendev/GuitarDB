using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface ICountryRepository
{
  Task<List<CountryExcerptDto>> GetAllAsync(string? name, string? id);
  Task<CountryExcerptDto?> GetByIdAsync(string id);
}
