import { z } from 'zod';

export const queueFilterSchema = z.object({
  entityType: z.enum(['', 'Brand', 'Guitar', 'Guitarist', 'Luthier']),
  name: z
    .string()
    .trim()
    .max(100, 'Entry name must be at most 100 characters.'),
});

export type QueueFilters = z.infer<typeof queueFilterSchema>;
