import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/catalog/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/catalog-filters';

import { luthierSchema } from '../types/luthier';

import { luthierKeys } from './query-keys';

export function useLuthiers(
  params: DirectorySearchParams,
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = luthierKeys.list(params);
  return useQuery({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const search = directorySearchQuery(params);
      return requestPage(`luthiers/?${search}`, luthierSchema, params, signal);
    },
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
