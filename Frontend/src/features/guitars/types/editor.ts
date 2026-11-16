import { z } from 'zod';

import type { EditorMode, EntityFormProps } from '@/types/entities';
import { createRevisionContentSchema } from '@/types/revisions';

import { guitarFieldLabels } from '../constants/field-labels';

import type { Guitar } from './guitar';
import type { GuitarRevision } from './revisions';

function relationshipSearch(label: string) {
  return z.string().max(100, `${label} name must be at most 100 characters`);
}

export const formSchema = createRevisionContentSchema(guitarFieldLabels).extend(
  {
    brandId: z.number().int().positive().nullable(),
    brandSearch: relationshipSearch(guitarFieldLabels.brand),
    luthierId: z.number().int().positive().nullable(),
    luthierSearch: relationshipSearch(guitarFieldLabels.luthier),
    countryId: z.string().nullable(),
  },
);

export type Values = z.infer<typeof formSchema>;

export type Mode = EditorMode;

export type FormProps = EntityFormProps<Guitar, GuitarRevision>;
