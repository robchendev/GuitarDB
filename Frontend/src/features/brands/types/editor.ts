import { z } from 'zod';

import type { EntityFormProps } from '@/types/entities';
import { revisionContentSchema } from '@/types/revisions';

import type { Brand } from './brand';
import type { BrandRevision } from './revisions';

export const formSchema = revisionContentSchema.extend({
  countryId: z.string().length(2).nullable(),
});

export type Values = z.infer<typeof formSchema>;
export type FormProps = EntityFormProps<Brand, BrandRevision>;
