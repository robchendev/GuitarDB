import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { EntityPage } from '@/types/entities';
import type { PageParams } from '@/types/pagination';
import {
  revisionMetadataSchema,
  type RevisionMetadata,
} from '@/types/revisions';
import { ApiError } from '@/utils/errors';

import type { MaterialResource } from '../types/material';

export function getMaterialHistoryQueryOptions(
  resource: MaterialResource,
  id: number | null,
  params: PageParams,
) {
  return queryOptions<EntityPage<RevisionMetadata> & { name: string }>({
    queryKey: [resource, 'history', id, params] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) => {
      const result = await requestPage(
        `${resource}/${id}/revisions?page=${params.page}&pageSize=${params.pageSize}`,
        revisionMetadataSchema,
        params,
        signal,
      );
      const name = result.headers.get(
        resource === 'materials'
          ? 'Material-Name'
          : 'Material-Construction-Grade-Name',
      );
      if (!name)
        throw new ApiError(502, 'GuitarDB did not return the entry name.');
      return { ...result, name: decodeURIComponent(name) };
    },
  });
}
