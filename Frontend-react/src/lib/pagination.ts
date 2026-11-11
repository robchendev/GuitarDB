import { z } from 'zod';
import { request } from './api';
import { ApiError } from './errors';

export const paginationSchema = z.object({
  currentPage: z.number().int().positive(),
  itemsPerPage: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export type Pagination = z.infer<typeof paginationSchema>;
export type PageParams = { page: number; pageSize: number };

export async function requestPage<T>(
  path: string,
  schema: z.ZodType<T>,
  params: PageParams,
  signal: AbortSignal,
) {
  const { data, headers } = await request(path, schema.array(), { signal });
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

export function routeId(value: string | undefined) {
  const id = Number(value);
  return /^[1-9]\d*$/.test(value ?? '') &&
    Number.isSafeInteger(id) &&
    id <= 2_147_483_647
    ? id
    : null;
}

export function boundedInteger(
  value: string | null,
  fallback: number,
  min: number,
  max: number,
) {
  if (!value) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number)
    ? Math.min(max, Math.max(min, number))
    : fallback;
}
