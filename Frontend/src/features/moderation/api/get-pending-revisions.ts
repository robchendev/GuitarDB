import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';
import { catalogRevisionSchema } from '@/types/revisions';

export function getPendingRevisionsQueryOptions(params: PageParams) {
  return queryOptions({
    queryKey: ['revisions', 'pending', params] as const,
    staleTime: 0,
    queryFn: ({ signal }) =>
      requestPage(
        `revisions/pending?page=${params.page}&pageSize=${params.pageSize}`,
        catalogRevisionSchema,
        params,
        signal,
      ),
  });
}
