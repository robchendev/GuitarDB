import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { guitaristDiffSchema, type GuitaristDiff } from '../types/revisions';

export function getGuitaristDiffQueryOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<GuitaristDiff>({
    queryKey: ['guitarists', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `guitarists/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          guitaristDiffSchema,
          { signal },
        )
      ).data,
  });
}
