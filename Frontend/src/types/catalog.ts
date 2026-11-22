import { z } from 'zod';

export const catalogExcerptSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});

export type CatalogExcerpt = z.infer<typeof catalogExcerptSchema>;
