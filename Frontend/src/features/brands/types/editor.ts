import { z } from 'zod';

import type { EntityFormProps } from '@/types/entities';
import { createRevisionContentSchema } from '@/types/revisions';
import { websitesFieldSchema } from '@/utils/external-link';

import { brandFieldLabels } from '../constants/field-labels';

import type { Brand } from './brand';
import type { BrandRevision } from './revisions';

export const formSchema = createRevisionContentSchema(brandFieldLabels).extend({
  countryId: z.string().length(2).nullable(),
  websites: websitesFieldSchema,
});

export type Values = z.infer<typeof formSchema>;
export type FormProps = EntityFormProps<Brand, BrandRevision>;

export function revisionInput(values: Values) {
  return {
    ...values,
    websites: values.websites.map(({ url }) => url),
  };
}
