import { QueryClient } from '@tanstack/react-query';

import { ApiError, isRateLimited } from '@/utils/errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) =>
        count < 1 && (!(error instanceof ApiError) || error.status >= 500),
      // Failed queries without data bypass refetchOnMount, including its 429 guard.
      retryOnMount: false,
      refetchOnWindowFocus: (query) => !isRateLimited(query.state.error),
      refetchOnReconnect: (query) => !isRateLimited(query.state.error),
      refetchOnMount: (query) => !isRateLimited(query.state.error),
    },
    mutations: { retry: false },
  },
});
