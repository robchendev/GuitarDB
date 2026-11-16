import { z } from 'zod';

import { revisionFieldLabels } from '@/types/revisions';

export const brandFieldLabels = {
  ...revisionFieldLabels,
  country: 'Country',
};

export const brandSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
});

export type Brand = z.infer<typeof brandSchema>;
