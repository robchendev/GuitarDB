using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Interfaces.Repository;
using Backend.Repository;

namespace Backend.Services;

public class UserProfileService(UserProfileRepository profiles, IUserRepository users)
{
  public async Task<ServiceResult<UserProfileDto>> GetProfileAsync(string username, CancellationToken ct)
  {
    var profile = await profiles.GetProfileAsync(username, ct);
    if (profile == null) return UserNotFound<UserProfileDto>(username);

    var preference = await profiles.GetPreferenceAsync(profile.Id, publicOnly: true, ct);
    return ServiceResult<UserProfileDto>.Success(200, profile with { SoundProfilePreference = preference?.Traits });
  }

  public Task<ServiceResult<PagedList<UserVoteActivityDto>>> GetVotesAsync(string username, PaginationParams page, CancellationToken ct)
    => GetActivityAsync(username, id => profiles.GetVotesAsync(id, page, ct));

  public Task<ServiceResult<PagedList<UserReviewActivityDto>>> GetReviewsAsync(string username, PaginationParams page, CancellationToken ct)
    => GetActivityAsync(username, id => profiles.GetReviewsAsync(id, page, ct));

  public Task<ServiceResult<PagedList<UserForumPostDto>>> GetPostsAsync(string username, PaginationParams page, CancellationToken ct)
    => GetActivityAsync(username, id => profiles.GetPostsAsync(id, page, ct));

  private async Task<ServiceResult<PagedList<T>>> GetActivityAsync<T>(string username, Func<int, Task<PagedList<T>>> getPage)
  {
    var user = await users.GetMemberAsync(username);
    return user == null ? UserNotFound<PagedList<T>>(username) : ServiceResult<PagedList<T>>.Success(200, await getPage(user.Id));
  }

  private static ServiceResult<T> UserNotFound<T>(string username)
    => ServiceResult<T>.Failure(404, $"User {username} not found");

  public async Task<UserSoundProfilePreferenceResponse> GetOwnPreferenceAsync(int userId, CancellationToken ct)
    => new(await profiles.GetPreferenceAsync(userId, publicOnly: false, ct));

  public async Task<ServiceResult<UserSoundProfilePreferenceResponse>> SavePreferenceAsync(
    int userId, UserSoundProfilePreferenceDto preference, CancellationToken ct)
    => await profiles.SavePreferenceAsync(userId, preference, ct) > 0
      ? ServiceResult<UserSoundProfilePreferenceResponse>.Success(200, new(preference))
      : ServiceResult<UserSoundProfilePreferenceResponse>.Failure(404, "Your account no longer exists.");

  public Task DeletePreferenceAsync(int userId, CancellationToken ct) => profiles.DeletePreferenceAsync(userId, ct);
}
