import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { reviewSchema } from '../types/reviews';

import { soundProfileKeys } from './sound-profile-query-keys';

export function getReviewQueryOptions(
  guitarId: number | null,
  authorId: number | null,
  viewerId: number | null,
) {
  return queryOptions({
    queryKey: [
      ...soundProfileKeys.all(guitarId ?? 0),
      'review',
      authorId,
      viewerId,
    ],
    enabled: guitarId !== null && authorId !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`guitars/${guitarId}/reviews/${authorId}`, reviewSchema, {
          signal,
        })
      ).data,
  });
}
