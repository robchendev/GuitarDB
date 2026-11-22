import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/catalog/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/catalog-filters';

import { guitaristSummarySchema } from '../types/guitarist';

import { guitaristKeys } from './query-keys';

export function useGuitarists(
  params: DirectorySearchParams,
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = guitaristKeys.list(params);
  return useQuery({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const search = directorySearchQuery(params);
      return requestPage(
        `guitarists/?${search}`,
        guitaristSummarySchema,
        params,
        signal,
      );
    },
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
