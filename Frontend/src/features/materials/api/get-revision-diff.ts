import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { materialDiffSchema, type MaterialDiff } from '../types/material';

export function getMaterialDiffQueryOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<MaterialDiff>({
    queryKey: ['materials', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `materials/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          materialDiffSchema,
          { signal },
        )
      ).data,
  });
}
