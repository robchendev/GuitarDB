import { useQuery } from '@tanstack/react-query';

import { requestPage, retainPageData } from '@/lib/pagination';

import { guitarFilterQuery } from '../guitar-filters';
import type { GuitarSearchParams } from '../types/guitar';
import { guitarSchema } from '../types/guitar';

import { guitarKeys } from './query-keys';

export function useGuitars(
  params: GuitarSearchParams,
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = guitarKeys.list(params);
  return useQuery({
    queryKey,
    enabled,
    queryFn: async ({ signal }) => {
      const search = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
      });
      if (params.name) search.set('name', params.name);
      if (params.filters) {
        for (const [key, value] of Object.entries(
          guitarFilterQuery(params.filters),
        )) {
          search.set(key, value);
        }
      }
      return requestPage(`guitars/?${search}`, guitarSchema, params, signal);
    },
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
