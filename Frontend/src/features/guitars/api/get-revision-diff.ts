import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { guitarDiffSchema } from '../types/revisions';

export function getGuitarDiffQueryOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions({
    queryKey: ['guitars', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `guitars/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          guitarDiffSchema,
          { signal },
        )
      ).data,
  });
}
