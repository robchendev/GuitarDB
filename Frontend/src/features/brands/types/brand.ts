import { z } from 'zod';

export const brandSchema = z.object({
  id: z.number().int().positive(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
  name: z.string(),
  description: z.string().nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
  hasGuitars: z.boolean(),
  websites: z.string().array(),
});

export type Brand = z.infer<typeof brandSchema>;
