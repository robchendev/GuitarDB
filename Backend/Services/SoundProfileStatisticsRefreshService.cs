using Backend.Common;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

public sealed class SoundProfileStatisticsRefreshService(IServiceScopeFactory scopes, TimeProvider time,
  ILogger<SoundProfileStatisticsRefreshService> logger) : BackgroundService
{
  private const int ConflictRetries = 2;
  private readonly TimeSpan interval = SearchConfiguration.SoundProfileVoteStatisticsFullRebuildInterval;

  public override async Task StartAsync(CancellationToken cancellationToken)
  {
    await RebuildAsync(cancellationToken);
    await base.StartAsync(cancellationToken);
  }

  protected override async Task ExecuteAsync(CancellationToken stoppingToken)
  {
    using var timer = new PeriodicTimer(interval, time);
    while (await timer.WaitForNextTickAsync(stoppingToken))
      await RebuildAsync(stoppingToken);
  }

  private async Task RebuildAsync(CancellationToken cancellationToken)
  {
    for (var attempt = 0; ; attempt++)
    {
      cancellationToken.ThrowIfCancellationRequested();
      try
      {
        await using var scope = scopes.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<ISoundProfileRepository>().RebuildStatisticsAsync(cancellationToken);
        logger.LogInformation("Rebuilt guitar sound profile vote statistics.");
        return;
      }
      catch (Exception exception) when (attempt < ConflictRetries && PostgresWriteConflict.IsMatch(exception))
      {
        logger.LogWarning(exception, "Retrying the guitar sound profile vote statistics rebuild after a write conflict.");
      }
      catch (Exception exception) when (exception is NpgsqlException or DbUpdateException
        || PostgresWriteConflict.IsMatch(exception) || exception.InnerException is NpgsqlException)
      {
        logger.LogError(exception, "Guitar sound profile vote statistics rebuild failed; the next scheduled rebuild will retry.");
        return;
      }
    }
  }
}
