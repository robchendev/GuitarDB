namespace Backend.DTOs;

public record DiscussionNotificationDto(int Id, bool Mentioned, bool Replied, DateTime CreatedAt, DateTime? ReadAt,
  string? AuthorName, int PostId, int? ThreadId, string? ThreadTitle, int? GuitarId, int? ReviewAuthorId,
  bool Followed, bool ReviewCommented);

public record DiscussionInboxDto(List<DiscussionNotificationDto> Items, int? NextCursor);

public record DiscussionNotificationSettings(bool Mentions, bool Replies, bool? ReviewComments);
