import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  materialSchema,
  type Material,
  type MaterialResource,
} from '../types/material';

export function getMaterialQueryOptions(
  resource: MaterialResource,
  id: number,
) {
  return queryOptions<Material>({
    queryKey: [resource, 'detail', id] as const,
    queryFn: async ({ signal }) =>
      (await request(`${resource}/${id}`, materialSchema, { signal })).data,
  });
}
