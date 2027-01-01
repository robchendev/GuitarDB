namespace Backend.DTOs;

public record HomeDto(
  List<HomeChangeDto> RecentChanges,
  List<HomeReviewDto> RecentReviews,
  List<HomeDiscussionDto> RecentDiscussions);

public record HomeChangeDto(
  int RevisionId,
  int? ParentRevisionId,
  string EntityType,
  int? EntityId,
  string EntityName,
  int? Version,
  string? AuthorUsername,
  DateTime CommittedAt);

public record HomeReviewDto(
  int GuitarId,
  string GuitarName,
  string? GuitarMakerName,
  int UserId,
  string? Username,
  string Excerpt,
  bool HasMore,
  DateTime UpdatedAt,
  bool? IsHidden);

public record HomeDiscussionDto(
  int Id,
  string Title,
  string[] Boards,
  bool IsHidden,
  int ReplyCount,
  int LastPostId,
  string? LastAuthorUsername,
  DateTime LastPostAt);
