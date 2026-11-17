import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { EntityPage } from '@/types/entities';
import type { PageParams } from '@/types/pagination';
import {
  revisionMetadataSchema,
  type RevisionMetadata,
} from '@/types/revisions';
import { ApiError } from '@/utils/errors';

export function getGuitaristHistoryQueryOptions(
  id: number | null,
  params: PageParams,
) {
  return queryOptions<EntityPage<RevisionMetadata> & { name: string }>({
    queryKey: ['guitarists', 'history', id, params] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) => {
      const result = await requestPage(
        `guitarists/${id}/revisions?committedOnly=true&page=${params.page}&pageSize=${params.pageSize}`,
        revisionMetadataSchema,
        params,
        signal,
      );
      const name = result.headers.get('Guitarist-Name');
      if (!name)
        throw new ApiError(502, 'GuitarDB did not return the guitarist name.');
      return { ...result, name };
    },
  });
}
