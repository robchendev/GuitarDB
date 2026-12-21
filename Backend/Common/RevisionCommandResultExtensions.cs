namespace Backend.Common;

public static class RevisionCommandResultExtensions
{
  public static async Task<ServiceResult<T>> LoadAsync<T>(this ServiceResult<int> result, Func<int, Task<T?>> load)
    where T : class
  {
    if (!result.IsSuccess)
      return ServiceResult<T>.Failure(result.StatusCode, result.Message!, result.RetryAfter);

    var data = await load(result.Data)
      ?? throw new InvalidOperationException($"The saved revision command result with ID '{result.Data}' could not be loaded.");
    return ServiceResult<T>.Success(result.StatusCode, data);
  }
}
