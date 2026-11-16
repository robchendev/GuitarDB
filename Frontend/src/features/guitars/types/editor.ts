import { z } from 'zod';

import type { EditorMode, EntityFormProps } from '@/types/entities';
import { revisionContentSchema } from '@/types/revisions';

import type { Guitar } from './guitar';
import type { GuitarRevision } from './revisions';

export const formSchema = revisionContentSchema.extend({
  brandId: z.number().int().positive().nullable(),
  brandSearch: z.string().max(100, 'Brand name must be at most 100 characters'),
  luthierId: z.number().int().positive().nullable(),
  luthierSearch: z
    .string()
    .max(100, 'Luthier name must be at most 100 characters'),
  countryId: z.string().nullable(),
});

export type Values = z.infer<typeof formSchema>;

export type Mode = EditorMode;

export type FormProps = EntityFormProps<Guitar, GuitarRevision>;
