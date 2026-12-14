namespace Backend.DTOs;

public sealed record UserProfileDto(int Id, DateTime CreatedAt, int PublishedEdits, int SoundProfileVotes, int ForumPosts,
  int Reviews)
{
  public SoundProfileInput? SoundProfilePreference { get; init; }
}

public sealed record UserVoteActivityDto(int GuitarId, string GuitarName, DateTime UpdatedAt, SoundProfileInput Traits);
public sealed record UserReviewActivityDto(int GuitarId, string GuitarName, DateTime UpdatedAt, string Excerpt, bool HasMore);
public sealed record UserForumPostDto(int Id, int ThreadId, string ThreadTitle, int Number, DateTime CreatedAt);
public sealed record UserSoundProfilePreferenceDto(SoundProfileInput Traits, bool IsPrivate);
public sealed record UserSoundProfilePreferenceResponse(UserSoundProfilePreferenceDto? Preference);
