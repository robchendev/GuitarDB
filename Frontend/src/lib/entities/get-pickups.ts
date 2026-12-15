import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import { pickupExcerptSchema } from '@/types/pickup';
import { lookupSearchParams } from '@/utils/lookup';

export function getPickupLookupQueryOptions(name: string) {
  return queryOptions({
    queryKey: ['pickups', 'lookup', name] as const,
    queryFn: async ({ signal }) => {
      const params = { page: 1, pageSize: 20 };
      const search = lookupSearchParams(name);
      search.set('pageSize', String(params.pageSize));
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
