import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { pickupDiffSchema, type PickupDiff } from '../types/pickup';

export function getPickupDiffQueryOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<PickupDiff>({
    queryKey: ['pickups', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `pickups/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          pickupDiffSchema,
          { signal },
        )
      ).data,
  });
}
