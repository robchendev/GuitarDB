import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/entities/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/entity-filters';

import { pickupSchema } from '../types/pickup';

export function usePickups(params: DirectorySearchParams, enabled: boolean) {
  const queryKey = ['pickups', 'list', params] as const;
  return useQuery({
    queryKey,
    enabled,
    queryFn: ({ signal }) =>
      requestPage(
        `pickups?${directorySearchQuery(params)}`,
        pickupSchema,
        params,
        signal,
      ),
    placeholderData: (data, previousQuery) =>
      retainPageData(data, previousQuery?.queryKey, queryKey),
  });
}
