using System.Text.RegularExpressions;
using Backend.DTOs;
using Backend.Entities;
using Backend.Repository;

namespace Backend.Services;

public partial class DiscussionNotificationService(DiscussionNotificationRepository repository)
{
  [GeneratedRegex(@"(?<![\w@.-])@([A-Za-z0-9-]{3,20})(?![\w@-])")]
  private static partial Regex MentionPattern();

  public Task NotifyAsync(DiscussionPost post, int senderId, int? replyAuthorId, CancellationToken ct)
  {
    var usernames = MentionPattern().Matches(post.Body).Select(match => match.Groups[1].Value.ToUpperInvariant())
      .Distinct(StringComparer.Ordinal).ToArray();
    return repository.DeliverAsync(post, senderId, usernames, replyAuthorId, ct);
  }

  public Task<DiscussionInboxDto> GetAsync(int recipientId, bool unreadOnly, int? before, CancellationToken ct)
    => repository.GetAsync(recipientId, unreadOnly, before, ct);

  public Task<bool> HasUnreadAsync(int recipientId, CancellationToken ct)
    => repository.HasUnreadAsync(recipientId, ct);

  public Task MarkReadAsync(int recipientId, int notificationId, CancellationToken ct)
    => repository.MarkReadAsync(recipientId, notificationId, ct);

  public Task<DiscussionNotificationSettings?> GetSettingsAsync(int recipientId, CancellationToken ct)
    => repository.GetSettingsAsync(recipientId, ct);

  public async Task<bool> SetSettingsAsync(int recipientId, DiscussionNotificationSettings settings, CancellationToken ct)
    => await repository.SetSettingsAsync(recipientId, settings, ct) == 1;
}
