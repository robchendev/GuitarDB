import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';
import { revisionMetadataWithEntityIdentifierSchema } from '@/types/revisions';

export function getDraftsQueryOptions(params: PageParams) {
  return queryOptions({
    queryKey: ['revisions', 'drafts', params] as const,
    staleTime: 0,
    queryFn: ({ signal }) =>
      requestPage(
        `revisions/drafts?page=${params.page}&pageSize=${params.pageSize}`,
        revisionMetadataWithEntityIdentifierSchema,
        params,
        signal,
      ),
  });
}
