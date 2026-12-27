using Backend.Common;
using Backend.DTOs;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class CountryService(ICountryRepository repository) : ICountryService
{
  public Task<List<CountryExcerptDto>> GetAllAsync(string? name, string? id)
    => repository.GetAllAsync(name, id);

  public async Task<ServiceResult<CountryExcerptDto>> GetByIdAsync(string id)
  {
    var country = await repository.GetByIdAsync(id);
    return country == null
      ? ServiceResult<CountryExcerptDto>.Failure(404, $"Country with ID {id} not found")
      : ServiceResult<CountryExcerptDto>.Success(200, country);
  }
}
