import { queryOptions, useQuery } from '@tanstack/react-query';
import { request } from '../../lib/api';
import { ApiError } from '../../lib/errors';
import { guitarSchema, paginationSchema } from './models';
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
      const { data, headers } = await request(
        `guitars/?${search}`,
        guitarSchema.array(),
        { signal },
      );
      let raw: unknown;
      try {
        raw = JSON.parse(headers.get('Pagination') ?? 'null') as unknown;
      } catch {
        throw new ApiError(502, 'Failed to load pagination data.');
      }
      const pagination = paginationSchema.safeParse(raw);
      if (
        !pagination.success ||
        pagination.data.currentPage !== params.page ||
        pagination.data.itemsPerPage !== params.pageSize ||
        data.length > params.pageSize ||
        pagination.data.totalPages !==
          Math.ceil(pagination.data.totalItems / params.pageSize)
      ) {
        throw new ApiError(502, 'Failed to load valid pagination data.');
      }
      return { items: data, pagination: pagination.data };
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
