using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface ICountryRepository
{
  Task<CountryExcerptDto?> GetByIdAsync(string id);
}
