import { useQuery } from '@tanstack/react-query';

import { requestPage, retainPageData } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';

import { luthierSchema } from '../types/luthier';

import { luthierKeys } from './query-keys';

export function useLuthiers(
  params: PageParams & { name: string },
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = luthierKeys.list(params);
  return useQuery({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const search = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
      });
      if (params.name) search.set('name', params.name);
      return requestPage(`luthiers/?${search}`, luthierSchema, params, signal);
    },
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
