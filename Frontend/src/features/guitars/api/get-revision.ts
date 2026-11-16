import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { guitarRevisionSchema, type GuitarRevision } from '../types/revisions';

export function getGuitarRevisionQueryOptions(id: number | null) {
  return queryOptions<GuitarRevision>({
    queryKey: ['guitars', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`guitars/revisions/${id}`, guitarRevisionSchema, {
          signal,
        })
      ).data,
  });
}
