import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { materialSchema, type Material } from '../types/material';

export function getMaterialQueryOptions(id: number) {
  return queryOptions<Material>({
    queryKey: ['materials', 'detail', id] as const,
    queryFn: async ({ signal }) =>
      (await request(`materials/${id}`, materialSchema, { signal })).data,
  });
}
