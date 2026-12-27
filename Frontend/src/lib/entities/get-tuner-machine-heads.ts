import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import {
  tunerMachineHeadExcerptSchema,
  tunerMachineHeadLabel,
} from '@/types/tuner-machine-head';
import { lookupSearchParams } from '@/utils/lookup';

export function getTunerMachineHeadLookupQueryOptions(name: string) {
  return queryOptions({
    queryKey: ['tuner-machine-heads', 'lookup', name] as const,
    queryFn: async ({ signal }) => {
      const params = { page: 1, pageSize: 20 };
      const search = lookupSearchParams(name);
      search.set('pageSize', String(params.pageSize));
      const { items } = await requestPage(
        `tuner-machine-heads?${search}`,
        tunerMachineHeadExcerptSchema,
        params,
        signal,
      );
      return items.map((record) => ({
        id: record.id,
        name: tunerMachineHeadLabel(record),
      }));
    },
  });
}
