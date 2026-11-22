export class ApiError extends Error {
  public readonly retryAt?: number;

  constructor(
    public readonly status: number,
    message: string,
    public readonly retryAfter?: number,
  ) {
    super(message);
    this.name = 'ApiError';
    if (retryAfter !== undefined) this.retryAt = Date.now() + retryAfter * 1000;
  }
}

export function isRateLimited(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 429;
}

export function canRefetchAfterRateLimit(error: unknown): boolean {
  return (
    !isRateLimited(error) ||
    (error.retryAt !== undefined && error.retryAt <= Date.now())
  );
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}
