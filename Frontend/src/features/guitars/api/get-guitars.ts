import { useQuery } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';

import type { GuitarSearchParams } from '../types/guitar';
import { guitarSchema } from '../types/guitar';

import { guitarKeys } from './query-keys';

export function useGuitars(params: GuitarSearchParams, enabled: boolean) {
  return useQuery({
    queryKey: guitarKeys.list(params),
    enabled,
    queryFn: async ({ signal }) => {
      const search = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
      });
      if (params.name) search.set('name', params.name);
      return requestPage(`guitars/?${search}`, guitarSchema, params, signal);
    },
  });
}
