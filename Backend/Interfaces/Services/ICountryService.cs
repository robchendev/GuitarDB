using Backend.Common;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface ICountryService
{
  Task<List<CountryExcerptDto>> GetAllAsync();
  Task<ServiceResult<CountryExcerptDto>> GetByIdAsync(string id);
}
