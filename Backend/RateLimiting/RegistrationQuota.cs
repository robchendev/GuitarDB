using System.Threading.RateLimiting;
using Microsoft.Extensions.Options;

namespace Backend.RateLimiting;

public sealed class RegistrationQuota : IDisposable
{
  private readonly object sync = new();
  private readonly TimeProvider time;
  private readonly ApiRateLimitOptions limits;
  private readonly ITimer timer;
  private readonly PartitionedRateLimiter<HttpContext> limiter;
  private readonly Dictionary<string, Queue<(RateLimitLease Lease, DateTimeOffset Expires)>> completed = new();

  public RegistrationQuota(TimeProvider time, IOptions<ApiRateLimitOptions> options)
  {
    this.time = time;
    limits = options.Value;
    limiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
      RateLimitPartition.GetConcurrencyLimiter(ApiRateLimits.ClientIp(context), _ => new ConcurrencyLimiterOptions
      {
        PermitLimit = limits.RegistrationsPerDay,
        QueueLimit = 0
      }));
    timer = time.CreateTimer(_ => ReleaseExpired(), null, ApiRateLimits.Minute, ApiRateLimits.Minute);
  }

  internal (RateLimitLease Lease, DateTimeOffset? RetryAt) Reserve(HttpContext context)
  {
    lock (sync)
    {
      ReleaseExpired();
      var lease = limiter.AttemptAcquire(context);
      DateTimeOffset? retryAt = null;
      if (!lease.IsAcquired && completed.TryGetValue(ApiRateLimits.ClientIp(context), out var registrations)
        && registrations.Count == limits.RegistrationsPerDay)
        retryAt = registrations.Peek().Expires;
      return (lease, retryAt);
    }
  }

  internal void Commit(string ip, RateLimitLease lease)
  {
    lock (sync)
    {
      if (!completed.TryGetValue(ip, out var registrations))
        completed[ip] = registrations = new();
      // Successful accounts keep their reserved permit for a rolling 24 hours.
      registrations.Enqueue((lease, time.GetUtcNow() + ApiRateLimits.RegistrationWindow));
    }
  }

  private void ReleaseExpired()
  {
    lock (sync)
    {
      var now = time.GetUtcNow();
      foreach (var (ip, registrations) in completed.ToArray())
      {
        while (registrations.TryPeek(out var first) && first.Expires <= now)
          registrations.Dequeue().Lease.Dispose();
        if (registrations.Count == 0) completed.Remove(ip);
      }
    }
  }

  public void Dispose()
  {
    timer.Dispose();
    lock (sync)
    {
      foreach (var registrations in completed.Values)
        foreach (var registration in registrations)
          registration.Lease.Dispose();
      completed.Clear();
      limiter.Dispose();
    }
  }
}

public sealed class RegistrationReservation(RegistrationQuota quota, TimeProvider time) : IDisposable
{
  private string? ip;
  private RateLimitLease? lease;
  private DateTimeOffset? retryAt;
  public bool IsAcquired => lease?.IsAcquired
    ?? throw new InvalidOperationException("Registration reservation has not been started.");
  public TimeSpan? RetryAfter => retryAt - time.GetUtcNow();

  internal void Reserve(HttpContext context)
  {
    if (lease != null) throw new InvalidOperationException("Registration reservation has already been started.");
    ip = ApiRateLimits.ClientIp(context);
    (lease, retryAt) = quota.Reserve(context);
  }

  public void RequireAvailable()
  {
    if (!IsAcquired) throw new RegistrationRateLimitException(RetryAfter);
  }

  public void Commit()
  {
    RequireAvailable();
    var acquired = lease ?? throw new InvalidOperationException("Registration reservation has already been completed.");
    quota.Commit(ip ?? throw new InvalidOperationException("Registration client is missing."), acquired);
    lease = null;
  }

  public void Dispose()
  {
    lease?.Dispose();
    lease = null;
  }
}

internal sealed class RegistrationRateLimitException(TimeSpan? retryAfter) : Exception
{
  public TimeSpan? RetryAfter { get; } = retryAfter;
}

internal sealed class RegistrationRateLimitMiddleware(RequestDelegate next)
{
  public async Task InvokeAsync(HttpContext context)
  {
    if (ApiRateLimits.Scope(context) != ApiRateLimitScope.Registration)
    {
      await next(context);
      return;
    }

    using var reservation = context.RequestServices.GetRequiredService<RegistrationReservation>();
    reservation.Reserve(context);
    try
    {
      // Validate invalid registrations even when the successful-account quota is full.
      await next(context);
    }
    catch (RegistrationRateLimitException exception)
    {
      await ApiRateLimits.WriteRejectionAsync(context, exception.RetryAfter, context.RequestAborted);
    }
  }
}
