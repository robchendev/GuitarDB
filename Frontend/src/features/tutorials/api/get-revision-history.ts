import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';
import {
  revisionMetadataSchema,
  type RevisionMetadata,
} from '@/types/revisions';
import type { EntityPage } from '@/types/entities';
import { ApiError } from '@/utils/errors';

export function getTutorialHistoryQueryOptions(
  id: number | null,
  params: PageParams,
) {
  return queryOptions<EntityPage<RevisionMetadata> & { name: string }>({
    queryKey: ['tutorials', 'history', id, params],
    enabled: id !== null,
    queryFn: async ({ signal }) => {
      const result = await requestPage(
        `tutorials/${id}/revisions?page=${params.page}&pageSize=${params.pageSize}`,
        revisionMetadataSchema,
        params,
        signal,
      );
      const name = result.headers.get('Tutorial-Name');
      if (!name) throw new ApiError(502, 'Tutorial name is missing.');
      return { ...result, name };
    },
  });
}
