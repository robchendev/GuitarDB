import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { luthierSchema, type Luthier } from '../types/luthier';

import { luthierKeys } from './query-keys';

export function getLuthierQueryOptions(id: number) {
  return queryOptions<Luthier>({
    queryKey: luthierKeys.detail(id),
    queryFn: async ({ signal }) =>
      (await request(`luthiers/${id}`, luthierSchema, { signal })).data,
  });
}
