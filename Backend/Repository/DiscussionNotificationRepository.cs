using System.Data;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class DiscussionNotificationRepository(DataContext context)
{
  public async Task DeliverAsync(DiscussionPost post, int senderId, string[] usernames, int? replyAuthorId, CancellationToken ct)
  {
    const int batchSize = 1000;
    if (replyAuthorId == senderId) replyAuthorId = null;
    int? forumPostId = post is ForumPost ? post.Id : null;
    int? forumThreadId = post is ForumPost { Number: > 1 } reply ? reply.ThreadId : null;
    int? guitarReviewId = post is ReviewComment comment ? comment.ReviewId : null;
    int? reviewCommentId = guitarReviewId.HasValue ? post.Id : null;
    if (usernames.Length == 0 && replyAuthorId == null && forumThreadId == null && guitarReviewId == null) return;

    await using var transaction = context.Database.CurrentTransaction is null
      ? await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct) : null;
    var recipients = context.Users.Where(user => user.NotifyMentions && usernames.Contains(user.NormalizedUserName!))
      .Select(user => new { UserId = user.Id, Mentioned = true, Replied = false, Followed = false, ReviewCommented = false })
      .Concat(context.Users.Where(user => user.NotifyReplies && replyAuthorId != null && user.Id == replyAuthorId)
        .Select(user => new { UserId = user.Id, Mentioned = false, Replied = true, Followed = false, ReviewCommented = false }))
      .Concat(context.DiscussionFollows.Where(follow =>
          (forumThreadId != null && follow.ForumThreadId == forumThreadId)
          || (guitarReviewId != null && follow.GuitarReviewId == guitarReviewId))
        .Select(follow => new { follow.UserId, Mentioned = false, Replied = false, Followed = true, ReviewCommented = false }))
      .Concat(context.GuitarReviews.Where(review => guitarReviewId != null && review.Id == guitarReviewId && review.User.NotifyReviewComments)
        .Select(review => new { review.UserId, Mentioned = false, Replied = false, Followed = false, ReviewCommented = true }))
      .Where(recipient => recipient.UserId != senderId)
      .GroupBy(recipient => recipient.UserId)
      .Select(group => new
      {
        UserId = group.Key,
        Mentioned = group.Count(recipient => recipient.Mentioned) > 0,
        Replied = group.Count(recipient => recipient.Replied) > 0,
        Followed = group.Count(recipient => recipient.Followed) > 0,
        ReviewCommented = group.Count(recipient => recipient.ReviewCommented) > 0
      });
    var after = 0;
    while (true)
    {
      var page = await recipients.Where(recipient => recipient.UserId > after)
        .OrderBy(recipient => recipient.UserId).Take(batchSize).ToArrayAsync(ct);
      if (page.Length == 0) break;
      var notifications = page.Select(recipient => new DiscussionNotification
      {
        RecipientId = recipient.UserId,
        ForumPostId = forumPostId,
        ReviewCommentId = reviewCommentId,
        Mentioned = recipient.Mentioned,
        Replied = recipient.Replied,
        Followed = recipient.Followed,
        ReviewCommented = recipient.ReviewCommented,
        CreatedAt = post.CreatedAt
      }).ToArray();
      context.DiscussionNotifications.AddRange(notifications);
      await context.SaveChangesAsync(ct);
      foreach (var notification in notifications) context.Entry(notification).State = EntityState.Detached;
      if (page.Length < batchSize) break;
      after = page[^1].UserId;
    }
    if (transaction != null) await transaction.CommitAsync(ct);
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
    var unread = Visible(recipientId).Where(item => item.ReadAt == null);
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
