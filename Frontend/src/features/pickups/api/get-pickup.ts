import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { pickupSchema, type Pickup } from '../types/pickup';

export function getPickupQueryOptions(id: number) {
  return queryOptions<Pickup>({
    queryKey: ['pickups', 'detail', id] as const,
    queryFn: async ({ signal }) =>
      (await request(`pickups/${id}`, pickupSchema, { signal })).data,
  });
}
