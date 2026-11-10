using Backend.Common;
using Backend.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

internal static class CatalogDeletion
{
  public static async Task<ServiceResult<object>> DeleteAsync(
    DataContext context, ILogger logger, string entityType, int id, Func<int, Task<bool>> delete)
  {
    if (!await delete(id))
      return ServiceResult<object>.Failure(400, $"{entityType} ID '{id}' does not exist");

    var failure = $"Could not delete {entityType} (other entities may reference it)";
    try
    {
      if (await context.SaveChangesAsync() <= 0)
        return ServiceResult<object>.Failure(500, failure);
    }
    catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation })
    {
      logger.LogWarning(ex, "{EntityType} {Id} could not be deleted because it is referenced.", entityType, id);
      return ServiceResult<object>.Failure(500, failure);
    }

    return ServiceResult<object>.Success(200, null);
  }
}
