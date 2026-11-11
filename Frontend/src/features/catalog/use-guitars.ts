import { queryOptions, useQuery } from '@tanstack/react-query';
import { request } from '../../lib/api';
import { requestPage } from '../../lib/pagination';
import { guitarSchema } from './models';
import type { GuitarSearchParams } from './models';

export const guitarKeys = {
  all: ['guitars'] as const,
  list: (params: GuitarSearchParams) => ['guitars', 'list', params] as const,
  detail: (id: number) => ['guitars', 'detail', id] as const,
};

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

export function guitarOptions(id: number) {
  return queryOptions({
    queryKey: guitarKeys.detail(id),
    queryFn: async ({ signal }) =>
      (await request(`guitars/${id}`, guitarSchema, { signal })).data,
  });
}
