import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import { pickupExcerptSchema } from '@/types/pickup';

export function getPickupLookupQueryOptions(name: string) {
  return queryOptions({
    queryKey: ['pickups', 'lookup', name] as const,
    queryFn: async ({ signal }) => {
      const params = { page: 1, pageSize: 20 };
      const search = new URLSearchParams({ name, pageSize: '20' });
      return (
        await requestPage(
          `pickups?${search}`,
          pickupExcerptSchema,
          params,
          signal,
        )
      ).items;
    },
  });
}
