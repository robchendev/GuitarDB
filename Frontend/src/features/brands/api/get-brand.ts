import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { brandSchema, type Brand } from '../types/brand';

import { brandKeys } from './query-keys';

export function getBrandQueryOptions(id: number) {
  return queryOptions<Brand>({
    queryKey: brandKeys.detail(id),
    queryFn: async ({ signal }) =>
      (await request(`brands/${id}`, brandSchema, { signal })).data,
  });
}
