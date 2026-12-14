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
    int? forumPostId = post is ForumPost ? post.Id : null;
    int? forumThreadId = post is ForumPost { Number: > 1 } reply ? reply.ThreadId : null;
    int? guitarReviewId = post is ReviewComment comment ? comment.ReviewId : null;
    int? reviewCommentId = guitarReviewId.HasValue ? post.Id : null;
    if (usernames.Length == 0 && replyAuthorId == null && forumThreadId == null && guitarReviewId == null) return;

    await context.Database.ExecuteSqlAsync($"""
      WITH recipients (user_id, mentioned, replied, followed, review_commented) AS (
        SELECT id, TRUE, FALSE, FALSE, FALSE
        FROM "AspNetUsers"
        WHERE notify_mentions AND normalized_user_name = ANY({usernames})

        UNION ALL
        SELECT id, FALSE, TRUE, FALSE, FALSE
        FROM "AspNetUsers"
        WHERE notify_replies AND id = CAST({replyAuthorId} AS integer)

        UNION ALL
        SELECT user_id, FALSE, FALSE, TRUE, FALSE
        FROM discussion_follows
        WHERE forum_thread_id = CAST({forumThreadId} AS integer)
          OR guitar_review_id = CAST({guitarReviewId} AS integer)

        UNION ALL
        SELECT r.user_id, FALSE, FALSE, FALSE, TRUE
        FROM guitar_reviews r
        JOIN "AspNetUsers" u ON u.id = r.user_id
        WHERE r.id = CAST({guitarReviewId} AS integer) AND u.notify_review_comments
      )
      INSERT INTO discussion_notifications
        (recipient_id, forum_post_id, review_comment_id, mentioned, replied, followed, review_commented, created_at)
      SELECT user_id, CAST({forumPostId} AS integer), CAST({reviewCommentId} AS integer),
        bool_or(mentioned), bool_or(replied), bool_or(followed), bool_or(review_commented), {post.CreatedAt}
      FROM recipients
      WHERE user_id <> {senderId}
      GROUP BY user_id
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
        item.ReviewCommentId == null ? null : item.ReviewComment!.Review.UserId,
        item.Followed, item.ReviewCommented))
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
      .Select(user => new DiscussionNotificationSettings(user.NotifyMentions, user.NotifyReplies, user.NotifyReviewComments))
      .SingleOrDefaultAsync(ct);

  public Task<int> SetSettingsAsync(int recipientId, DiscussionNotificationSettings settings, CancellationToken ct)
    => context.Users.Where(user => user.Id == recipientId)
      .ExecuteUpdateAsync(setters => setters.SetProperty(user => user.NotifyMentions, settings.Mentions)
        .SetProperty(user => user.NotifyReplies, settings.Replies)
        .SetProperty(user => user.NotifyReviewComments, user => settings.ReviewComments ?? user.NotifyReviewComments), ct);
}
