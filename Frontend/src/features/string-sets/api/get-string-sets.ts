import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/entities/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/entity-filters';

import { stringSetSchema } from '../types/string-set';

export function useStringSets(
  params: DirectorySearchParams,
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = ['string-sets', 'list', params] as const;
  return useQuery({
    queryKey,
    enabled,
    queryFn: ({ signal }) =>
      requestPage(
        `string-sets?${directorySearchQuery(params)}`,
        stringSetSchema,
        params,
        signal,
      ),
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
