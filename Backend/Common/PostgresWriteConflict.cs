using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Common;

internal static class PostgresWriteConflict
{
  public static bool IsMatch(Exception exception)
    => FindPostgresException(exception) is { } postgres && IsConflict(postgres);

  public static bool IsUniqueViolation(Exception exception)
    => FindPostgresException(exception)?.SqlState == PostgresErrorCodes.UniqueViolation;

  public static bool IsSerializationFailure(Exception exception)
    => FindPostgresException(exception)?.SqlState == PostgresErrorCodes.SerializationFailure;

  private static PostgresException? FindPostgresException(Exception exception) => exception switch
  {
    PostgresException postgres => postgres,
    DbUpdateException { InnerException: { } inner } => FindPostgresException(inner),
    InvalidOperationException { InnerException: { } inner } => FindPostgresException(inner),
    _ => null
  };

  private static bool IsConflict(PostgresException exception)
    => exception.SqlState is PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected
      or PostgresErrorCodes.UniqueViolation or PostgresErrorCodes.ForeignKeyViolation;
}
