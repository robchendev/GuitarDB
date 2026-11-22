import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/catalog/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/catalog-filters';

import { guitarSchema } from '../types/guitar';

import { guitarKeys } from './query-keys';

export function useGuitars(
  params: DirectorySearchParams,
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = guitarKeys.list(params);
  return useQuery({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const search = directorySearchQuery(params);
      return requestPage(`guitars/?${search}`, guitarSchema, params, signal);
    },
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
