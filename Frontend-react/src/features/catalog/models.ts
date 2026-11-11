import { z } from 'zod';

export const guitarSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
  luthier: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
});
export type Guitar = z.infer<typeof guitarSchema>;
export const paginationSchema = z.object({
  currentPage: z.number().int().positive(),
  itemsPerPage: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export type Pagination = z.infer<typeof paginationSchema>;
export type GuitarSearchParams = {
  page: number;
  pageSize: number;
  name: string;
};
