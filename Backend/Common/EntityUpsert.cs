using System.Data;
using Backend.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;

namespace Backend.Common;

internal static class EntityUpsert
{
  public static async Task<int> SaveAsync<TEntity>(DataContext context, TEntity entity, Func<Task<int>> update,
    string constraint, CancellationToken ct) where TEntity : class
  {
    while (true)
    {
      ct.ThrowIfCancellationRequested();
      var changed = await update();
      if (changed != 0) return changed;
      try
      {
        context.Add(entity);
        await context.SaveChangesAsync(ct);
        return 1;
      }
      catch (DbUpdateException exception) when (CanRetryInsert(context, exception, constraint))
      {
        context.GetService<ILoggerFactory>().CreateLogger("Backend.Common.EntityUpsert")
          .LogDebug("Retrying an insert after a concurrent write to {Constraint}.", constraint);
      }
      finally
      {
        context.Entry(entity).State = EntityState.Detached;
      }
    }
  }

  public static async Task<int> AddAsync<TEntity>(DataContext context, IQueryable<TEntity> existing, TEntity entity,
    string constraint, CancellationToken ct) where TEntity : class
  {
    if (await existing.AnyAsync(ct)) return 0;
    try
    {
      context.Add(entity);
      await context.SaveChangesAsync(ct);
      return 1;
    }
    catch (DbUpdateException exception) when (CanRetryInsert(context, exception, constraint))
    {
      return 0;
    }
    finally
    {
      context.Entry(entity).State = EntityState.Detached;
    }
  }

  private static bool CanRetryInsert(DataContext context, DbUpdateException exception, string constraint)
    => exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } postgres
      && postgres.ConstraintName == constraint
      && (context.Database.CurrentTransaction is null
        || context.Database.CurrentTransaction.GetDbTransaction().IsolationLevel == IsolationLevel.ReadCommitted);
}
