namespace Backend.DTOs;

public sealed record ContributionPermissionsDto(bool CanEdit, bool CanVote, bool CanReview,
  bool EditingPaused, bool ReviewsPaused, bool IsModerator);
public sealed record ModerationSettingsDto(bool EditingPaused, bool ReviewsPaused, uint RowVersion);
public sealed record EntityLockDto(bool IsLocked, uint RowVersion);
public sealed record ReviewVisibilityDto(bool IsHidden, uint RowVersion);
public sealed record UserControlsInput(bool CanEdit, bool CanVote, bool CanReview, bool CanPostInForum, bool CountVotes, string ConcurrencyStamp);
public sealed record UserControlsDto(int Id, string? Username, bool CanEdit, bool CanVote, bool CanReview, bool CanPostInForum,
  bool CountVotes, bool IsStaff, string ConcurrencyStamp);
public sealed record ModerationAuditDto(int Id, string? Actor, DateTime CreatedAt, string Action,
  string TargetType, int TargetId, string Before, string After);
