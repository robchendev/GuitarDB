import { z } from 'zod';

import type { Guitar } from './guitar';
import type { GuitarRevision } from './revisions';

export const formSchema = z.object({
  name: z
    .string()
    .min(1, 'Please enter a name')
    .max(100, 'Name must be at most 100 characters')
    .refine((value) => value.trim().length > 0, 'Please enter a name'),
  description: z
    .string()
    .max(2000, 'Description must be at most 2000 characters'),
  comment: z
    .string()
    .min(1, 'Please enter a comment')
    .max(300, 'Comment must be at most 300 characters')
    .refine((value) => value.trim().length > 0, 'Please enter a comment'),
  luthierId: z.number().int().positive().nullable(),
  luthierSearch: z
    .string()
    .max(100, 'Luthier name must be at most 100 characters'),
  countryId: z.string().nullable(),
});

export type Values = z.infer<typeof formSchema>;

export type Mode = 'create' | 'edit' | 'revision';

export type FormProps = {
  mode: Mode;
  id: number | null;
  initial: Guitar | GuitarRevision | null;
  reload: () => void;
  reloading: boolean;
};
