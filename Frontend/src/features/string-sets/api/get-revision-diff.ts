import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { stringSetDiffSchema, type StringSetDiff } from '../types/string-set';

export function getStringSetDiffQueryOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<StringSetDiff>({
    queryKey: ['string-sets', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `string-sets/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          stringSetDiffSchema,
          { signal },
        )
      ).data,
  });
}
