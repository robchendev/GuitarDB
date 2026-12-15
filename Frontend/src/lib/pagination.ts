import { hashKey } from '@tanstack/react-query';
import { z } from 'zod';

import type { PageParams } from '@/types/pagination';
import { paginationSchema } from '@/types/pagination';
import { ApiError } from '@/utils/errors';

import { request } from './api-client';

type PageQueryKey = readonly [string, string, PageParams, ...unknown[]];

export function retainPageData<T>(
  data: T | undefined,
  previous: PageQueryKey | undefined,
  current: PageQueryKey,
) {
  const scope = (key: PageQueryKey) => [
    key[0],
    key[1],
    { ...key[2], page: 0 },
    ...key.slice(3),
  ];
  return previous && hashKey(scope(previous)) === hashKey(scope(current))
    ? data
    : undefined;
}

export async function requestPage<T>(
  path: string,
  schema: z.ZodType<T>,
  params: PageParams,
  signal: AbortSignal,
  options?: { anonymous?: boolean },
) {
  const { data, headers } = await request(path, schema.array(), {
    signal,
    ...options,
  });
  let value: unknown;
  try {
    value = JSON.parse(headers.get('Pagination') ?? 'null') as unknown;
  } catch {
    throw new ApiError(502, 'Failed to load pagination data.');
  }
  const result = paginationSchema.safeParse(value);
  if (
    !result.success ||
    result.data.currentPage !== params.page ||
    result.data.itemsPerPage !== params.pageSize ||
    data.length > params.pageSize ||
    result.data.totalPages !==
      Math.ceil(result.data.totalItems / params.pageSize)
  ) {
    throw new ApiError(502, 'Failed to load valid pagination data.');
  }
  return { items: data, pagination: result.data, headers };
}
