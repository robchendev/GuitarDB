import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { stringSetSchema, type StringSet } from '../types/string-set';

export function getStringSetQueryOptions(id: number) {
  return queryOptions<StringSet>({
    queryKey: ['string-sets', 'detail', id] as const,
    queryFn: async ({ signal }) =>
      (await request(`string-sets/${id}`, stringSetSchema, { signal })).data,
  });
}
