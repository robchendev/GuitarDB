import { z } from 'zod';

import type { EditorMode, EntityFormProps } from '@/types/entities';
import { createRevisionContentSchema } from '@/types/revisions';

import { guitarFieldLabels, type Guitar } from './guitar';
import type { GuitarRevision } from './revisions';

export const formSchema = createRevisionContentSchema(guitarFieldLabels).extend(
  {
    brandId: z.number().int().positive().nullable(),
    brandSearch: z
      .string()
      .max(
        100,
        `${guitarFieldLabels.brand} name must be at most 100 characters`,
      ),
    luthierId: z.number().int().positive().nullable(),
    luthierSearch: z
      .string()
      .max(
        100,
        `${guitarFieldLabels.luthier} name must be at most 100 characters`,
      ),
    countryId: z.string().nullable(),
  },
);

export type Values = z.infer<typeof formSchema>;

export type Mode = EditorMode;

export type FormProps = EntityFormProps<Guitar, GuitarRevision>;
