import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import { stringSetExcerptSchema, stringSetLabel } from '@/types/string-set';

export function getStringSetLookupQueryOptions(name: string) {
  return queryOptions({
    queryKey: ['string-sets', 'lookup', name] as const,
    queryFn: async ({ signal }) => {
      const params = { page: 1, pageSize: 20 };
      const search = new URLSearchParams({ pageSize: '20' });
      if (name.startsWith('#')) {
        const id = name.slice(1).trim();
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2_147_483_647)
          throw new Error('Use # followed by a positive whole-number ID.');
        search.set('id', id);
      } else {
        search.set('name', name);
      }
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
