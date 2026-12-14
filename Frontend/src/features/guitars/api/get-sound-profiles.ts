import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';

import { soundProfileSchema } from '../types/sound-profile';

import { soundProfileKeys } from './sound-profile-query-keys';

export function getSoundProfilesQueryOptions(
  guitarId: number,
  page: number,
  moderatorId: number | null = null,
) {
  return queryOptions({
    queryKey: [...soundProfileKeys.list(guitarId, page), moderatorId],
    queryFn: ({ signal }) =>
      requestPage(
        `guitars/${guitarId}/sound-profiles?page=${page}&pageSize=10`,
        soundProfileSchema,
        { page, pageSize: 10 },
        signal,
      ),
  });
}
