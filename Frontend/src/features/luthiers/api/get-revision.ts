import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  luthierRevisionSchema,
  type LuthierRevision,
} from '../types/revisions';

export function getLuthierRevisionQueryOptions(id: number | null) {
  return queryOptions<LuthierRevision>({
    queryKey: ['luthiers', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`luthiers/revisions/${id}`, luthierRevisionSchema, {
          signal,
        })
      ).data,
  });
}
