import { z } from 'zod';

export const materialSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
});

export type MaterialResource = 'materials' | 'material-construction-grades';

export type Material = z.infer<typeof materialSchema>;
