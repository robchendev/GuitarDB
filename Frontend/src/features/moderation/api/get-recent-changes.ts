import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import { revisionMetadataWithEntityIdentifierSchema } from '@/types/revisions';

export function getRecentChangesQueryOptions(page: number) {
  return queryOptions({
    queryKey: ['revisions', 'recent', page],
    queryFn: ({ signal }) =>
      requestPage(
        `revisions/recent?page=${page}&pageSize=20`,
        revisionMetadataWithEntityIdentifierSchema,
        { page, pageSize: 20 },
        signal,
      ),
  });
}
