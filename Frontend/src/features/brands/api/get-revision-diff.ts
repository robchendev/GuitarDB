import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { brandDiffSchema, type BrandDiff } from '../types/revisions';

export function getBrandDiffQueryOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<BrandDiff>({
    queryKey: ['brands', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `brands/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          brandDiffSchema,
          { signal },
        )
      ).data,
  });
}
