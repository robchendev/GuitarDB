import { z } from 'zod';

export const luthierSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
});

export type Luthier = z.infer<typeof luthierSchema>;
