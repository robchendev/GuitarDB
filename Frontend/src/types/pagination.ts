import { z } from 'zod';

export const paginationSchema = z.object({
  currentPage: z.number().int().positive(),
  itemsPerPage: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export type Pagination = z.infer<typeof paginationSchema>;

export type PageParams = { page: number; pageSize: number };
