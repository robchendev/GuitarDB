using Backend.Common;
using Backend.DTOs;
using Backend.Entities;
using Backend.Repository;

namespace Backend.Services;

public class DiscussionNotificationService(DiscussionNotificationRepository repository)
{
  public Task NotifyAsync(DiscussionPost post, int senderId, int? replyAuthorId, CancellationToken ct)
  {
    var usernames = DiscussionMentions.Find(post.Body).Select(mention => mention.NormalizedName)
      .Distinct(StringComparer.Ordinal).ToArray();
    return repository.DeliverAsync(post, senderId, usernames, replyAuthorId, ct);
  }

  public Task<DiscussionInboxDto> GetAsync(int recipientId, bool unreadOnly, int? before, CancellationToken ct)
    => repository.GetAsync(recipientId, unreadOnly, before, ct);

  public Task<bool> HasUnreadAsync(int recipientId, CancellationToken ct)
    => repository.HasUnreadAsync(recipientId, ct);

  public Task MarkReadAsync(int recipientId, int? notificationId, CancellationToken ct)
    => repository.MarkReadAsync(recipientId, notificationId, ct);

  public Task<DiscussionNotificationSettings?> GetSettingsAsync(int recipientId, CancellationToken ct)
    => repository.GetSettingsAsync(recipientId, ct);

  public async Task<bool> SetSettingsAsync(int recipientId, DiscussionNotificationSettings settings, CancellationToken ct)
    => await repository.SetSettingsAsync(recipientId, settings, ct) == 1;
}
