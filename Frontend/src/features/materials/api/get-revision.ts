import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  materialRevisionSchema,
  type MaterialRevision,
} from '../types/material';

export function getMaterialRevisionQueryOptions(id: number | null) {
  return queryOptions<MaterialRevision>({
    queryKey: ['materials', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`materials/revisions/${id}`, materialRevisionSchema, {
          signal,
        })
      ).data,
  });
}
