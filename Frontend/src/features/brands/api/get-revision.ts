import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { brandRevisionSchema, type BrandRevision } from '../types/revisions';

export function getBrandRevisionQueryOptions(id: number | null) {
  return queryOptions<BrandRevision>({
    queryKey: ['brands', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`brands/revisions/${id}`, brandRevisionSchema, {
          signal,
        })
      ).data,
  });
}
