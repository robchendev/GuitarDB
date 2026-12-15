import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { pickupRevisionSchema, type PickupRevision } from '../types/pickup';

export function getPickupRevisionQueryOptions(id: number | null) {
  return queryOptions<PickupRevision>({
    queryKey: ['pickups', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`pickups/revisions/${id}`, pickupRevisionSchema, {
          signal,
        })
      ).data,
  });
}
