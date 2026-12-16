import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { userProfileSchema } from '../types/profile';

export function userProfileKey(username: string) {
  return ['users', 'public-profile', username.toUpperCase()] as const;
}

export function getUserProfileQueryOptions(username: string) {
  return queryOptions({
    queryKey: userProfileKey(username),
    staleTime: 0,
    gcTime: 0,
    queryFn: async ({ signal }) =>
      (
        await request(
          `users/${encodeURIComponent(username)}/profile`,
          userProfileSchema,
          { signal, anonymous: true },
        )
      ).data,
  });
}
