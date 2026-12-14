using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Backend.Entities;

namespace Backend.DTOs;

public record ForumBoardDto(string Id, string Name);
public record ForumThreadDto(int Id, string Title, string[] Boards);
public record ForumTopicDto(int Id, string Title, bool IsHidden, int ReplyCount,
  string? Starter, int LastPostId, string? LastPoster, DateTime LastPostAt);
public record DiscussionPostDto(int Id, int Number, int? AuthorId, string? AuthorName, string? Body,
  DateTime CreatedAt, DateTime? EditedAt, bool IsHidden, int? ReplyToId, int? ReplyToNumber)
{
  public IReadOnlyList<DiscussionMentionDto> Mentions { get; set; } = [];
}

public record DiscussionMentionDto(int Start, int Length, string Username);
public record DiscussionPageDto(List<DiscussionPostDto> Posts, int Page, int TotalPages, int TotalCount,
  bool CanReply, bool CanModerate, bool IsFollowing);
public record DiscussionPostLinkDto(int Id);

public class DiscussionPostInput
{
  [Required, StringLength(DiscussionPost.BodyLimit)]
  public required string Body { get; init; }
}

public class DiscussionReplyInput : DiscussionPostInput
{
  [Range(1, int.MaxValue)]
  public int? ReplyToId { get; init; }
}

public class DiscussionEditInput : DiscussionPostInput
{
  [JsonRequired]
  public DateTime? EditedAt { get; init; }
}

public class ForumThreadInput : DiscussionPostInput
{
  [Required, StringLength(ForumThread.TitleLimit)]
  public required string Title { get; init; }

  [Required, MinLength(1)]
  public required string[] Boards { get; init; }
}

public record DiscussionVisibilityInput(bool IsHidden);
