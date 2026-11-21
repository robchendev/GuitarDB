import { useQuery } from '@tanstack/react-query';

import { requestPage, retainPageData } from '@/lib/pagination';

import { guitarFilterDefinitions } from '../guitar-filters';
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
      for (const { key } of guitarFilterDefinitions) {
        const value = params[key];
        if (value !== undefined) search.set(key, String(value));
      }
      if (params.match === 'any') search.set('match', params.match);
      return requestPage(`guitars/?${search}`, guitarSchema, params, signal);
    },
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
