import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { preferenceResponseSchema } from '../types/profile';

export const preferencePath = 'account/sound-profile-preference';

export function ownPreferenceKey(userId: number) {
  return ['users', 'own-sound-profile-preference', userId] as const;
}

export function getSoundProfilePreferenceQueryOptions(userId: number) {
  return queryOptions({
    queryKey: ownPreferenceKey(userId),
    staleTime: 0,
    gcTime: 0,
    queryFn: async ({ signal }) =>
      (await request(preferencePath, preferenceResponseSchema, { signal }))
        .data,
  });
}
