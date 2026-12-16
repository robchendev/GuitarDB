import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  materialDiffSchema,
  type MaterialDiff,
  type MaterialResource,
} from '../types/material';

export function getMaterialDiffQueryOptions(
  resource: MaterialResource,
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<MaterialDiff>({
    queryKey: [resource, 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `${resource}/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          materialDiffSchema,
          { signal },
        )
      ).data,
  });
}
