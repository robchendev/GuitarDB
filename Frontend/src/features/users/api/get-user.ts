import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { memberSchema } from '../types/user';

export function getUserQueryOptions(username: string | undefined) {
  return queryOptions({
    queryKey: ['users', 'profile', username] as const,
    enabled: Boolean(username && username.length <= 20),
    queryFn: async ({ signal }) =>
      (
        await request(
          `users/${encodeURIComponent(username ?? '')}`,
          memberSchema,
          { signal },
        )
      ).data,
  });
}
