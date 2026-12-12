import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { soundProfileSummarySchema } from '../types/sound-profile';

import { soundProfileKeys } from './sound-profile-query-keys';

export function getSoundProfileSummaryQueryOptions(guitarId: number) {
  return queryOptions({
    queryKey: soundProfileKeys.summary(guitarId),
    queryFn: async ({ signal }) =>
      (
        await request(
          `guitars/${guitarId}/sound-profiles/summary`,
          soundProfileSummarySchema,
          { signal, anonymous: true },
        )
      ).data,
  });
}
