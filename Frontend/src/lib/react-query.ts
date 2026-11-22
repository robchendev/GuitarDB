import { QueryClient } from '@tanstack/react-query';

import { ApiError, canRefetchAfterRateLimit } from '@/utils/errors';

class ApiQueryClient extends QueryClient {
  override defaultQueryOptions: QueryClient['defaultQueryOptions'] = (
    options,
  ) => {
    const defaulted = super.defaultQueryOptions(options);
    if (options._defaulted) return defaulted;
    const enabled = defaulted.enabled;
    // Compose the caller's enabled condition so empty-query mounts are guarded too.
    defaulted.enabled = (query) =>
      canRefetchAfterRateLimit(query.state.error) &&
      (typeof enabled === 'function' ? enabled(query) : enabled !== false);
    return defaulted;
  };
}

export const queryClient = new ApiQueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) =>
        count < 1 && (!(error instanceof ApiError) || error.status >= 500),
    },
    mutations: { retry: false },
  },
});
