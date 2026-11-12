import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { guitarSchema } from '../types/guitar';

import { guitarKeys } from './query-keys';

export function getGuitarQueryOptions(id: number) {
  return queryOptions({
    queryKey: guitarKeys.detail(id),
    queryFn: async ({ signal }) =>
      (await request(`guitars/${id}`, guitarSchema, { signal })).data,
  });
}
