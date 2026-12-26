import { z } from 'zod';

import type { EntityFormProps } from '@/types/entities';
import { createRevisionContentSchema } from '@/types/revisions';
import { websitesFieldSchema } from '@/utils/external-link';

import { luthierFieldLabels } from '../constants/field-labels';

import type { Luthier } from './luthier';
import type { LuthierRevision } from './revisions';

export const formSchema = createRevisionContentSchema(
  luthierFieldLabels,
).extend({
  countryId: z.string().length(2).nullable(),
  websites: websitesFieldSchema,
});

export type Values = z.infer<typeof formSchema>;
export type FormProps = EntityFormProps<Luthier, LuthierRevision>;

export function revisionInput(values: Values) {
  return {
    ...values,
    websites: values.websites.map(({ url }) => url),
  };
}
