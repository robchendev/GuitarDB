using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Common;

internal static class PostgresWriteConflict
{
  public static bool IsMatch(Exception exception) => exception switch
  {
    PostgresException postgres => IsConflict(postgres),
    DbUpdateException { InnerException: PostgresException postgres } => IsConflict(postgres),
    InvalidOperationException { InnerException: PostgresException postgres } => IsConflict(postgres),
    InvalidOperationException { InnerException: DbUpdateException { InnerException: PostgresException postgres } } => IsConflict(postgres),
    _ => false
  };

  private static bool IsConflict(PostgresException exception)
    => exception.SqlState is PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected
      or PostgresErrorCodes.UniqueViolation or PostgresErrorCodes.ForeignKeyViolation;
}
