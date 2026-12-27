using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface ISoundProfileService
{
  Task<ServiceResult<Dictionary<string, SoundProfileTraitDto>>> GetSummaryAsync(int guitarId, CancellationToken cancellationToken);
  Task<ServiceResult<PagedList<SoundProfileVoteDto>>> GetAllAsync(int guitarId, SoundProfileParams parameters, CancellationToken cancellationToken, bool moderator = false);
  Task<ServiceResult<MySoundProfileDto>> GetMineAsync(int guitarId, int? userId, CancellationToken cancellationToken);
  Task<ServiceResult<PagedList<GuitarReviewExcerptDto>>> GetReviewExcerptsAsync(int guitarId, SoundProfileParams parameters, bool moderator, CancellationToken cancellationToken);
  Task<ServiceResult<GuitarReviewDto>> GetReviewAsync(int guitarId, int userId, int? viewerId, bool moderator, CancellationToken cancellationToken);
  Task<ServiceResult<MyGuitarReviewDto>> GetMyReviewAsync(int guitarId, int? userId, CancellationToken cancellationToken);
  Task<ServiceResult<bool>> SaveVoteAsync(int guitarId, int? userId, SoundProfilePatchInput input, CancellationToken cancellationToken);
  Task<ServiceResult<bool>> SaveReviewAsync(int guitarId, int? userId, GuitarReviewInput input, CancellationToken cancellationToken);
  Task<ServiceResult<bool>> RemoveVoteAsync(int guitarId, int? userId, CancellationToken cancellationToken);
  Task<ServiceResult<bool>> RemoveReviewAsync(int guitarId, int? userId, CancellationToken cancellationToken);
  Task<ServiceResult<bool>> DeleteAsync(int guitarId, int? actorId, int ownerId, bool canModerate, CancellationToken cancellationToken);
}
