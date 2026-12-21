import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/entities/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/entity-filters';

import { guitarDirectorySchema } from '../types/guitar';

import { guitarKeys } from './query-keys';

export function useGuitars(
  params: DirectorySearchParams,
  enabled: boolean,
  retainPreviousPage = false,
  sort = 'newest',
) {
  const queryKey = guitarKeys.list(params, sort);
  return useQuery({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const search = directorySearchQuery(params);
      search.set('sort', sort);
      return requestPage(
        `guitars/?${search}`,
        guitarDirectorySchema,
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
