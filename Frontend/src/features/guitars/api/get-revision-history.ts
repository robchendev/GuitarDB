import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';
import { revisionMetadataSchema } from '@/types/revisions';
import { ApiError } from '@/utils/errors';

export function getGuitarHistoryQueryOptions(
  id: number | null,
  params: PageParams,
) {
  return queryOptions({
    queryKey: ['guitars', 'history', id, params] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) => {
      const result = await requestPage(
        `guitars/${id}/revisions?committedOnly=true&page=${params.page}&pageSize=${params.pageSize}`,
        revisionMetadataSchema,
        params,
        signal,
      );
      const name = result.headers.get('Guitar-Name');
      if (!name)
        throw new ApiError(502, 'GuitarDB did not return the guitar name.');
      return { ...result, name };
    },
  });
}
