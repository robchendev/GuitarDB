import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import { stringSetExcerptSchema, stringSetLabel } from '@/types/string-set';
import { lookupSearchParams } from '@/utils/lookup';

export function getStringSetLookupQueryOptions(name: string) {
  return queryOptions({
    queryKey: ['string-sets', 'lookup', name] as const,
    queryFn: async ({ signal }) => {
      const params = { page: 1, pageSize: 20 };
      const search = lookupSearchParams(name);
      search.set('pageSize', String(params.pageSize));
      const { items } = await requestPage(
        `string-sets?${search}`,
        stringSetExcerptSchema,
        params,
        signal,
      );
      return items.map((record) => ({
        id: record.id,
        name: stringSetLabel(record),
      }));
    },
  });
}
