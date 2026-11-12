import { z } from 'zod';

export const memberSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().nullable(),
});

export type Member = z.infer<typeof memberSchema>;
