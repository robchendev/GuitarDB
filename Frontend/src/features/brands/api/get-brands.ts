import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/catalog/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/catalog-filters';

import { brandSchema } from '../types/brand';

import { brandKeys } from './query-keys';

export function useBrands(
  params: DirectorySearchParams,
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = brandKeys.list(params);
  return useQuery({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const search = directorySearchQuery(params);
      return requestPage(`brands/?${search}`, brandSchema, params, signal);
    },
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
