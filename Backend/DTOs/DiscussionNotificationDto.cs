using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public record DiscussionNotificationDto(int Id, bool Mentioned, bool Replied, DateTime CreatedAt, DateTime? ReadAt,
  int PostId, int? ThreadId, string? ThreadTitle, int? GuitarId, int? ReviewAuthorId,
  bool Followed, bool ReviewCommented);

public record DiscussionInboxDto(List<DiscussionNotificationDto> Items, int? NextCursor);

public record DiscussionNotificationReadUpdate([AllowedValues(true)] bool IsRead);

public record DiscussionNotificationSettings(bool Mentions, bool Replies, bool? ReviewComments);
