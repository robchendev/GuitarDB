import { z } from 'zod';

export const luthierSchema = z.object({
  id: z.number().int().positive(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
  name: z.string(),
  description: z.string().nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
  websites: z.string().array(),
});

export type Luthier = z.infer<typeof luthierSchema>;
