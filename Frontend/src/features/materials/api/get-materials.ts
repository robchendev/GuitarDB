import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/entities/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/entity-filters';

import { materialSchema, type MaterialResource } from '../types/material';

export function useMaterials(
  resource: MaterialResource,
  params: DirectorySearchParams,
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = [resource, 'list', params] as const;
  return useQuery({
    queryKey,
    enabled,
    queryFn: ({ signal }) =>
      requestPage(
        `${resource}?${directorySearchQuery(params)}`,
        materialSchema,
        params,
        signal,
      ),
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
