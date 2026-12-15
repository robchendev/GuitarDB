import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  revisionSchemaFor,
  type MaterialRevision,
  type MaterialResource,
} from '../types/material';

export function getMaterialRevisionQueryOptions(
  resource: MaterialResource,
  id: number | null,
) {
  return queryOptions<MaterialRevision>({
    queryKey: [resource, 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `${resource}/revisions/${id}`,
          revisionSchemaFor(resource),
          {
            signal,
          },
        )
      ).data,
  });
}
