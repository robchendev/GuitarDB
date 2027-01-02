import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/entities/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/entity-filters';

import { brandSchema } from '../types/brand';

import { brandKeys } from './query-keys';

export function useBrands(params: DirectorySearchParams, enabled: boolean) {
  const queryKey = brandKeys.list(params);
  return useQuery({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const search = directorySearchQuery(params);
      return requestPage(`brands/?${search}`, brandSchema, params, signal);
    },
    placeholderData: (data, previousQuery) =>
      retainPageData(data, previousQuery?.queryKey, queryKey),
  });
}
