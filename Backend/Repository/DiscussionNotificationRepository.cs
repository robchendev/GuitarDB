using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class DiscussionNotificationRepository(DataContext context)
{
  public async Task DeliverAsync(DiscussionPost post, int senderId, string[] usernames, int? replyAuthorId, CancellationToken ct)
  {
    if (replyAuthorId == senderId) replyAuthorId = null;
    if (usernames.Length == 0 && replyAuthorId == null) return;
    int? forumPostId = post is ForumPost ? post.Id : null;
    int? reviewCommentId = post is ReviewComment ? post.Id : null;
    await context.Database.ExecuteSqlAsync($"""
      INSERT INTO discussion_notifications
        (recipient_id, forum_post_id, review_comment_id, mentioned, replied, created_at)
      SELECT id, CAST({forumPostId} AS integer), CAST({reviewCommentId} AS integer),
        notify_mentions AND COALESCE(normalized_user_name = ANY({usernames}), FALSE),
        notify_replies AND COALESCE(id = CAST({replyAuthorId} AS integer), FALSE),
        {post.CreatedAt}
      FROM "AspNetUsers"
      WHERE id <> {senderId}
        AND ((notify_mentions AND normalized_user_name = ANY({usernames}))
          OR (notify_replies AND id = CAST({replyAuthorId} AS integer)))
      """, ct);
  }

  private IQueryable<DiscussionNotification> Visible(int recipientId)
    => context.DiscussionNotifications.Where(item => item.RecipientId == recipientId)
      .Where(item => (item.ForumPost != null && !item.ForumPost.IsHidden
          && !item.ForumPost.Thread.Posts.Any(post => post.Number == 1 && post.IsHidden))
        || (item.ReviewComment != null && !item.ReviewComment.IsHidden && !item.ReviewComment.Review.IsHidden));

  public async Task<DiscussionInboxDto> GetAsync(int recipientId, bool unreadOnly, int? before, CancellationToken ct)
  {
    const int pageSize = 25;
    var query = Visible(recipientId);
    if (unreadOnly) query = query.Where(item => item.ReadAt == null);
    if (before.HasValue) query = query.Where(item => item.Id < before);
    var items = await query.OrderByDescending(item => item.Id).Take(pageSize + 1)
      .Select(item => new DiscussionNotificationDto(item.Id, item.Mentioned, item.Replied, item.CreatedAt, item.ReadAt,
        item.ForumPostId != null ? item.ForumPost!.Author!.UserName : item.ReviewComment!.Author!.UserName,
        item.ForumPostId ?? item.ReviewCommentId!.Value,
        item.ForumPostId == null ? null : item.ForumPost!.ThreadId,
        item.ForumPostId == null ? null : item.ForumPost!.Thread.Title,
        item.ReviewCommentId == null ? null : item.ReviewComment!.Review.GuitarId,
        item.ReviewCommentId == null ? null : item.ReviewComment!.Review.UserId))
      .ToListAsync(ct);
    if (items.Count <= pageSize) return new(items, null);
    items.RemoveAt(pageSize);
    return new(items, items[^1].Id);
  }

  public Task<bool> HasUnreadAsync(int recipientId, CancellationToken ct)
    => Visible(recipientId).AnyAsync(item => item.ReadAt == null, ct);

  public Task<int> MarkReadAsync(int recipientId, int? notificationId, CancellationToken ct)
  {
    var unread = context.DiscussionNotifications.Where(item => item.RecipientId == recipientId && item.ReadAt == null);
    if (notificationId is int id) unread = unread.Where(item => item.Id == id);
    return unread.ExecuteUpdateAsync(setters => setters.SetProperty(item => item.ReadAt, DateTime.UtcNow), ct);
  }

  public Task<DiscussionNotificationSettings?> GetSettingsAsync(int recipientId, CancellationToken ct)
    => context.Users.Where(user => user.Id == recipientId)
      .Select(user => new DiscussionNotificationSettings(user.NotifyMentions, user.NotifyReplies)).SingleOrDefaultAsync(ct);

  public Task<int> SetSettingsAsync(int recipientId, DiscussionNotificationSettings settings, CancellationToken ct)
    => context.Users.Where(user => user.Id == recipientId)
      .ExecuteUpdateAsync(setters => setters.SetProperty(user => user.NotifyMentions, settings.Mentions)
        .SetProperty(user => user.NotifyReplies, settings.Replies), ct);
}
