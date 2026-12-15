import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';

import { reviewExcerptSchema } from '../types/reviews';

import { soundProfileKeys } from './sound-profile-query-keys';

export function getReviewsQueryOptions(
  guitarId: number,
  page: number,
  viewerId: number | null,
) {
  return queryOptions({
    queryKey: [...soundProfileKeys.all(guitarId), 'reviews', page, viewerId],
    queryFn: ({ signal }) =>
      requestPage(
        `guitars/${guitarId}/reviews?page=${page}&pageSize=10`,
        reviewExcerptSchema,
        { page, pageSize: 10 },
        signal,
      ),
  });
}
