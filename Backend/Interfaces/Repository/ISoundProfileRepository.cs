using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Repository;

public interface ISoundProfileRepository
{
  Task<bool> GuitarExistsAsync(int guitarId, CancellationToken cancellationToken);
  Task<Dictionary<string, SoundProfileTraitDto>> GetSummaryAsync(int guitarId, CancellationToken cancellationToken);
  Task RebuildStatisticsAsync(CancellationToken cancellationToken);
  Task<PagedList<SoundProfileVoteDto>> GetAllAsync(int guitarId, SoundProfileParams parameters, bool moderator = false);
  Task<PagedList<GuitarReviewExcerptDto>> GetReviewExcerptsAsync(int guitarId, SoundProfileParams parameters, bool moderator);
  Task<GuitarReviewDto?> GetReviewAsync(int guitarId, int userId, bool includeHidden, CancellationToken cancellationToken);
  Task<MyGuitarReviewDto> GetMyReviewAsync(int guitarId, int userId, CancellationToken cancellationToken);
  Task<SoundProfileVoteDto?> GetMineAsync(int guitarId, int userId, CancellationToken cancellationToken);
  Task SaveVoteAsync(int guitarId, int userId, SoundProfilePatchInput input, CancellationToken cancellationToken);
  Task SaveReviewAsync(int guitarId, int userId, string review, CancellationToken cancellationToken);
  Task<bool> RemoveVoteAsync(int guitarId, int userId, CancellationToken cancellationToken);
  Task<bool> RemoveReviewAsync(int guitarId, int userId, CancellationToken cancellationToken);
  Task<bool> DeleteAsync(int guitarId, int userId, CancellationToken cancellationToken);
}
