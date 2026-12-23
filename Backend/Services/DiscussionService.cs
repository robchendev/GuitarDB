using System.Data;
using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class DiscussionService(DiscussionRepository repository, DiscussionNotificationService notifications, DataContext context)
{
  private static readonly ForumBoardDto[] boards =
  [
    new("general", "General"),
    new("guitars", "Guitars"),
    new("site", "GuitarDB")
  ];

  public IReadOnlyList<ForumBoardDto> Boards => boards;

  public async Task<ServiceResult<PagedList<ForumTopicDto>>> GetTopicsAsync(string? board, int page, int pageSize,
    DiscussionActor actor, CancellationToken ct)
  {
    if (board != null && !boards.Any(option => option.Id == board))
      return ServiceResult<PagedList<ForumTopicDto>>.Failure(404, "Board not found.");
    return ServiceResult<PagedList<ForumTopicDto>>.Success(200,
      await repository.GetTopicsAsync(board, page, pageSize, actor.CanModerate, ct));
  }

  public async Task<ServiceResult<ForumThreadDto>> GetThreadAsync(int threadId, DiscussionActor actor, CancellationToken ct)
    => await repository.GetThreadAsync(threadId, actor.CanModerate, ct) is { } thread
      ? ServiceResult<ForumThreadDto>.Success(200, thread)
      : ServiceResult<ForumThreadDto>.Failure(404, "Thread not found.");

  public async Task<ServiceResult<DiscussionPageDto>> GetPostsAsync(DiscussionTarget target, int page, int? postId,
    DiscussionActor actor, CancellationToken ct)
  {
    // Keep parent visibility, the permalink lookup, and the post page on the same snapshot.
    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
    if (await repository.FindAsync(target, actor, ct, includeFollow: true) is not { } location)
      return ServiceResult<DiscussionPageDto>.Failure(404, "Discussion not found.");
    var posts = await repository.GetPostsAsync(location, page, postId, 25, actor, ct);
    return posts == null
      ? ServiceResult<DiscussionPageDto>.Failure(404, "Post not found.")
      : ServiceResult<DiscussionPageDto>.Success(200, posts);
  }

  public Task<ServiceResult<bool>> SetFollowingAsync(DiscussionTarget target, DiscussionActor actor, bool following, CancellationToken ct)
    => WriteAsync(actor, async userId =>
    {
      if (await repository.FindAsync(target, actor, ct) is not { } location)
        return ServiceResult<bool>.Failure(404, "Discussion not found.");
      if (following && location.IsHidden)
        return ServiceResult<bool>.Failure(403, "This discussion is hidden.");

      await repository.SetFollowingAsync(location, userId, following, ct);
      return ServiceResult<bool>.Success(204, true);
    }, ct);

  public Task<ServiceResult<DiscussionPostLinkDto>> StartThreadAsync(ForumThreadInput input, DiscussionActor actor, CancellationToken ct)
    => WriteAsync(actor, async actorId =>
    {
      if (input.Boards.Length > boards.Length || input.Boards.Distinct().Count() != input.Boards.Length
        || input.Boards.Any(id => !boards.Any(board => board.Id == id)))
        return ServiceResult<DiscussionPostLinkDto>.Failure(400, "Choose one or more valid boards.");
      if (!await CanPostInForumAsync(actorId, ct))
        return ServiceResult<DiscussionPostLinkDto>.Failure(403, ForumPostingNotPermitted);
      var thread = await repository.AddThreadAsync(new ForumThread
      {
        Title = input.Title.Trim(),
        Boards = boards.Where(board => input.Boards.Contains(board.Id)).Select(board => board.Id).ToArray(),
        Posts = [new ForumPost { Number = 1, AuthorId = actorId, Body = MultilineText.Normalize(input.Body) }]
      }, ct);
      await notifications.NotifyAsync(thread.Posts[0], actorId, null, ct);
      return ServiceResult<DiscussionPostLinkDto>.Success(201, new DiscussionPostLinkDto(thread.Id));
    }, ct);

  public Task<ServiceResult<DiscussionPostLinkDto>> ReplyAsync(DiscussionTarget target, DiscussionReplyInput input,
    DiscussionActor actor, CancellationToken ct)
    => WriteAsync(actor, async actorId =>
    {
      if (!target.IsReview && !await CanPostInForumAsync(actorId, ct))
        return ServiceResult<DiscussionPostLinkDto>.Failure(403, ForumPostingNotPermitted);
      if (await repository.FindAsync(target, actor, ct) is not { } location)
        return ServiceResult<DiscussionPostLinkDto>.Failure(404, "Discussion not found.");
      if (location.IsHidden)
        return ServiceResult<DiscussionPostLinkDto>.Failure(403, "This discussion is hidden.");
      ReplyTarget? parent = null;
      if (input.ReplyToId is int replyToId)
      {
        parent = await repository.FindReplyTargetAsync(location, replyToId, ct);
        if (parent == null) return ServiceResult<DiscussionPostLinkDto>.Failure(404, "The post you replied to is unavailable.");
      }
      var post = await repository.AddPostAsync(location, actorId, MultilineText.Normalize(input.Body), input.ReplyToId, ct);
      await notifications.NotifyAsync(post, actorId, parent?.AuthorId, ct);
      return ServiceResult<DiscussionPostLinkDto>.Success(201, new DiscussionPostLinkDto(post.Id));
    }, ct);

  public Task<ServiceResult<bool>> EditAsync(DiscussionTarget target, int postId, DiscussionEditInput input,
    DiscussionActor actor, CancellationToken ct)
    => ChangePostAsync(target, postId, actor, (location, post, actorId) =>
    {
      if (!actor.CanModerate && (post.AuthorId != actorId || post.IsHidden || location.IsHidden))
        return ServiceResult<bool>.Failure(403, "You cannot edit this post.");
      if (post.EditedAt != input.EditedAt)
        return ServiceResult<bool>.Failure(409, "This post changed. Copy your edits and reopen the editor before saving.");
      var body = MultilineText.Normalize(input.Body);
      if (post.Body != body)
      {
        post.Body = body;
        post.EditedAt = DateTime.UtcNow;
        if (actorId != post.AuthorId) Audit(actorId, "Edit post", post, new { Edited = false }, new { Edited = true });
      }
      return ServiceResult<bool>.Success(204, true);
    }, ct);

  public Task<ServiceResult<bool>> SetVisibilityAsync(DiscussionTarget target, int postId, bool hidden,
    DiscussionActor actor, CancellationToken ct)
    => ChangePostAsync(target, postId, actor, (_, post, actorId) =>
    {
      if (!actor.CanModerate) return ServiceResult<bool>.Failure(403, "Only moderators can hide or restore posts.");
      Audit(actorId, hidden ? "Hide post" : "Restore post", post, new { post.IsHidden }, new { IsHidden = hidden });
      post.IsHidden = hidden;
      return ServiceResult<bool>.Success(204, true);
    }, ct);

  public Task<ServiceResult<bool>> DeleteAsync(DiscussionTarget target, int postId, DiscussionActor actor, CancellationToken ct)
    => ChangePostAsync(target, postId, actor, (_, post, actorId) =>
    {
      if (!actor.CanModerate) return ServiceResult<bool>.Failure(403, "Only moderators can delete posts.");
      Audit(actorId, "Delete post", post, new { Deleted = false }, new { Deleted = true });
      repository.DeletePost(post);
      return ServiceResult<bool>.Success(204, true);
    }, ct);

  private Task<ServiceResult<bool>> ChangePostAsync(DiscussionTarget target, int postId, DiscussionActor actor,
    Func<DiscussionLocation, DiscussionPost, int, ServiceResult<bool>> change, CancellationToken ct)
    => WriteAsync(actor, async actorId =>
    {
      if (await repository.FindAsync(target, actor, ct) is not { } location
        || await repository.FindPostAsync(location, postId, ct) is not { } post)
        return ServiceResult<bool>.Failure(404, "Post not found.");
      var result = change(location, post, actorId);
      if (result.IsSuccess) await context.SaveChangesAsync(ct);
      return result;
    }, ct);

  private const string ForumPostingNotPermitted = "Forum posting is not permitted.";

  private Task<bool> CanPostInForumAsync(int userId, CancellationToken ct)
    => context.Users.AnyAsync(u => u.Id == userId && u.CanPostInForum, ct);

  private void Audit(int actorId, string action, DiscussionPost post, object before, object after)
    => ModerationService.Record(context, actorId, action, post is ReviewComment ? "Review comment" : "Forum post",
      post.Id, before, after);

  private async Task<ServiceResult<T>> WriteAsync<T>(DiscussionActor actor, Func<int, Task<ServiceResult<T>>> write, CancellationToken ct)
  {
    if (actor.Id is not int actorId) return ServiceResult<T>.Failure(401, "Sign in to continue.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
      var result = await write(actorId);
      if (result.IsSuccess) await transaction.CommitAsync(ct);
      return result;
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      return ServiceResult<T>.Failure(409, "The discussion changed while you were posting. Try again.");
    }
  }
}
