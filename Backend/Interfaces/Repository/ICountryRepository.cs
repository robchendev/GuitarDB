using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface ICountryRepository
{
  Task<List<CountryExcerptDto>> GetAllAsync();
  Task<CountryExcerptDto?> GetByIdAsync(string id);
}
