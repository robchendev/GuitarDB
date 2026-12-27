using Backend.Common;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface ICountryService
{
  Task<List<CountryExcerptDto>> GetAllAsync(string? name, string? id);
  Task<ServiceResult<CountryExcerptDto>> GetByIdAsync(string id);
}
