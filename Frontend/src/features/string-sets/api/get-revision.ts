import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  stringSetRevisionSchema,
  type StringSetRevision,
} from '../types/string-set';

export function getStringSetRevisionQueryOptions(id: number | null) {
  return queryOptions<StringSetRevision>({
    queryKey: ['string-sets', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`string-sets/revisions/${id}`, stringSetRevisionSchema, {
          signal,
        })
      ).data,
  });
}
