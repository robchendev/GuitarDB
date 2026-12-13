import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';
import { revisionMetadataWithEntityIdentifierSchema } from '@/types/revisions';

export function getPendingRevisionsQueryOptions(
  params: PageParams & { entityType: string; name: string },
) {
  const search = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
    ...(params.entityType ? { entityType: params.entityType } : {}),
    ...(params.name ? { name: params.name } : {}),
  });
  return queryOptions({
    queryKey: ['revisions', 'pending', params] as const,
    staleTime: 0,
    queryFn: ({ signal }) =>
      requestPage(
        `revisions/pending?${search}`,
        revisionMetadataWithEntityIdentifierSchema,
        params,
        signal,
      ),
  });
}
