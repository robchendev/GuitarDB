import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';
import { revisionMetadataWithEntityIdentifierSchema } from '@/types/revisions';

export function getApprovedRevisionsQueryOptions(params: PageParams) {
  const search = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  return queryOptions({
    queryKey: ['revisions', 'approved', params] as const,
    staleTime: 0,
    queryFn: ({ signal }) =>
      requestPage(
        `revisions/approved?${search}`,
        revisionMetadataWithEntityIdentifierSchema,
        params,
        signal,
      ),
  });
}
