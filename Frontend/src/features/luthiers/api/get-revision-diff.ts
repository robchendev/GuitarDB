import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { luthierDiffSchema, type LuthierDiff } from '../types/revisions';

export function getLuthierDiffQueryOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<LuthierDiff>({
    queryKey: ['luthiers', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `luthiers/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          luthierDiffSchema,
          { signal },
        )
      ).data,
  });
}
