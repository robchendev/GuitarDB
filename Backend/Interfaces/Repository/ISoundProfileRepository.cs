using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface ISoundProfileRepository
{
  Task<bool> GuitarExistsAsync(int guitarId, CancellationToken cancellationToken);
  Task<Dictionary<string, SoundProfileTraitDto>> GetSummaryAsync(int guitarId, CancellationToken cancellationToken);
  Task<PagedList<SoundProfileVoteDto>> GetAllAsync(int guitarId, PaginationParams parameters, bool moderator = false);
  Task<SoundProfileVoteDto?> GetMineAsync(int guitarId, int userId, CancellationToken cancellationToken);
  Task SaveAsync(int guitarId, int userId, SoundProfileInput input, CancellationToken cancellationToken);
  Task<bool> DeleteAsync(int guitarId, int userId, CancellationToken cancellationToken);
}
