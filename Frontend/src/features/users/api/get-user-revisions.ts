import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';

import { userRevisionSchema } from '../types/revisions';

export function getUserRevisionsQueryOptions(
  userId: number,
  params: PageParams,
  status: string,
  contributions: boolean,
) {
  return queryOptions({
    staleTime: 0,
    queryKey: [
      'revisions',
      contributions ? 'contributions' : 'user',
      userId,
      params,
      status,
    ] as const,
    queryFn: ({ signal }) =>
      requestPage(
        `${contributions ? `revisions/committed/${userId}` : `users/${userId}/revisions`}?page=${params.page}&pageSize=${params.pageSize}${status ? `&status=${encodeURIComponent(status)}` : ''}`,
        userRevisionSchema,
        params,
        signal,
      ),
  });
}
