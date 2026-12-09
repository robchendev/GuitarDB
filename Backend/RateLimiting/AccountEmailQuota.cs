namespace Backend.RateLimiting;

public sealed class AccountEmailQuota : IDisposable
{
  internal static TimeSpan Window => TimeSpan.FromMinutes(30);
  private readonly object sync = new();
  private readonly TimeProvider time;
  private readonly Dictionary<(int UserId, bool Recovery), DateTimeOffset> recipients = new();
  private readonly ITimer cleanup;

  public AccountEmailQuota(TimeProvider time)
  {
    this.time = time;
    cleanup = time.CreateTimer(_ => ReleaseExpired(), null, Window, Window);
  }

  public bool TryAcquire(int userId, bool recovery = false)
  {
    lock (sync)
    {
      var now = time.GetUtcNow();
      var key = (userId, recovery);
      if (recipients.TryGetValue(key, out var expires) && expires > now) return false;
      recipients[key] = now + Window;
      return true;
    }
  }

  private void ReleaseExpired()
  {
    lock (sync)
    {
      var now = time.GetUtcNow();
      foreach (var recipient in recipients.Where(pair => pair.Value <= now).Select(pair => pair.Key).ToArray())
        recipients.Remove(recipient);
    }
  }

  public void Dispose() => cleanup.Dispose();
}
