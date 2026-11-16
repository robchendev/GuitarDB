import { z } from 'zod';

import { revisionFieldLabels } from '@/types/revisions';

export const guitarFieldLabels = {
  ...revisionFieldLabels,
  brand: 'Brand',
  luthier: 'Luthier',
  country: 'Made in',
};

export const guitarSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
  brand: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  luthier: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
});

export type Guitar = z.infer<typeof guitarSchema>;

export type GuitarSearchParams = {
  page: number;
  pageSize: number;
  name: string;
};
