import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { guitarSchema, type Guitar } from '../types/guitar';

import { guitarKeys } from './query-keys';

export function getGuitarQueryOptions(id: number) {
  return queryOptions<Guitar>({
    queryKey: guitarKeys.detail(id),
    queryFn: async ({ signal }) =>
      (await request(`guitars/${id}`, guitarSchema, { signal })).data,
  });
}
