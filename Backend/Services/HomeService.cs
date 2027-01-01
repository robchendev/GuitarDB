using Backend.DTOs;
using Backend.Repository;

namespace Backend.Services;

public class HomeService(HomeRepository repository)
{
  public Task<HomeDto> GetHomeAsync(bool canModerate, CancellationToken cancellationToken)
    => repository.GetHomeAsync(canModerate, cancellationToken);
}
