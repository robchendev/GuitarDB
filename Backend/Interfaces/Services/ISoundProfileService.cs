using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface ISoundProfileService
{
  Task<ServiceResult<Dictionary<string, SoundProfileTraitDto>>> GetSummaryAsync(int guitarId, CancellationToken cancellationToken);
  Task<ServiceResult<PagedList<SoundProfileVoteDto>>> GetAllAsync(int guitarId, PaginationParams parameters, CancellationToken cancellationToken, bool moderator = false);
  Task<ServiceResult<MySoundProfileDto>> GetMineAsync(int guitarId, int? userId, CancellationToken cancellationToken);
  Task<ServiceResult<bool>> SaveAsync(int guitarId, int? userId, SoundProfileInput input, CancellationToken cancellationToken);
  Task<ServiceResult<bool>> DeleteAsync(int guitarId, int? actorId, int? ownerId, bool canModerate, CancellationToken cancellationToken);
}
