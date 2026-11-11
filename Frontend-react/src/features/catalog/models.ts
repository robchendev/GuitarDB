import { z } from 'zod';

export const guitarSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
  luthier: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
});
export type Guitar = z.infer<typeof guitarSchema>;
export { paginationSchema } from '../../lib/pagination';
export type { Pagination } from '../../lib/pagination';
export type GuitarSearchParams = {
  page: number;
  pageSize: number;
  name: string;
};
