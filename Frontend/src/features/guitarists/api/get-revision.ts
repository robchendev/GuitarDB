import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  guitaristRevisionSchema,
  type GuitaristRevision,
} from '../types/revisions';

export function getGuitaristRevisionQueryOptions(id: number | null) {
  return queryOptions<GuitaristRevision>({
    queryKey: ['guitarists', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`guitarists/revisions/${id}`, guitaristRevisionSchema, {
          signal,
        })
      ).data,
  });
}
