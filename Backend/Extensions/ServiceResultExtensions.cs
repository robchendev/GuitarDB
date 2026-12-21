using Backend.Common;
using Backend.RateLimiting;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Extensions;

public static class ServiceResultExtensions
{
  public static IActionResult ToActionResult<T>(this ServiceResult<T> result)
    => result.StatusCode == StatusCodes.Status429TooManyRequests
      ? new RateLimitActionResult(result.RetryAfter)
      : result.IsSuccess
        ? new ObjectResult(result.Data) { StatusCode = result.StatusCode }
        : new ObjectResult(result.Message) { StatusCode = result.StatusCode };

  public static IActionResult ToPagedActionResult<T>(this PagedList<T> page, HttpResponse response)
  {
    response.AddPaginationHeader(page);
    return new OkObjectResult(page);
  }

  public static IActionResult ToPagedActionResult<T>(this ServiceResult<PagedList<T>> result, HttpResponse response)
  {
    if (result.IsSuccess && result.Data != null)
      response.AddPaginationHeader(result.Data);
    return result.ToActionResult();
  }

  public static IActionResult ToHistoryActionResult(this ServiceResult<RevisionHistory> result, HttpResponse response, string entityType, bool encodeName = false)
  {
    if (!result.IsSuccess)
      return result.ToActionResult();

    var history = result.Data ?? throw new InvalidOperationException("Revision history is missing.");
    response.AddPaginationHeader(history.Revisions);
    response.Headers.Append($"{entityType}-Name", encodeName ? Uri.EscapeDataString(history.EntityName) : history.EntityName);
    response.Headers.AccessControlExposeHeaders = $"Pagination, {entityType}-Name";
    return new ObjectResult(history.Revisions) { StatusCode = result.StatusCode };
  }

  private sealed class RateLimitActionResult(TimeSpan? retryAfter) : IActionResult
  {
    public Task ExecuteResultAsync(ActionContext context)
      => ApiRateLimits.WriteRejectionAsync(context.HttpContext, retryAfter, context.HttpContext.RequestAborted);
  }
}
