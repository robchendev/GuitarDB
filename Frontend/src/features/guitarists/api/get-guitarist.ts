import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { guitaristSchema, type Guitarist } from '../types/guitarist';

import { guitaristKeys } from './query-keys';

export function getGuitaristQueryOptions(id: number) {
  return queryOptions<Guitarist>({
    queryKey: guitaristKeys.detail(id),
    queryFn: async ({ signal }) =>
      (await request(`guitarists/${id}`, guitaristSchema, { signal })).data,
  });
}
