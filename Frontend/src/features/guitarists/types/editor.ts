import { z } from 'zod';

import type { EntityFormProps } from '@/types/entities';
import { createRevisionContentSchema } from '@/types/revisions';
import { isExternalLink } from '@/utils/external-link';

import { guitaristFieldLabels } from '../constants/field-labels';

import type { Guitarist } from './guitarist';
import { genderSchema } from './guitarist';
import type { GuitaristRevision } from './revisions';

const externalUrlSchema = z.string().refine(isExternalLink, {
  message:
    'Use a full HTTP or HTTPS URL (up to 2048 characters) without credentials, whitespace or backslashes.',
});

export const formSchema = createRevisionContentSchema(guitaristFieldLabels)
  .extend({
    countryId: z.string().length(2).nullable(),
    gender: genderSchema,
    websites: z.object({ url: externalUrlSchema }).array().max(10),
    platforms: z
      .object({
        platform: z
          .string()
          .trim()
          .min(1, 'Enter a platform name.')
          .max(100)
          .refine((value) => !/\p{Cc}/u.test(value), {
            message: 'Platform names cannot contain control characters.',
          }),
        url: externalUrlSchema,
      })
      .array()
      .max(100),
    guitars: z
      .object({
        guitarId: z.number().int().positive(),
        isPrimary: z.boolean(),
      })
      .array(),
    brandIds: z.number().int().positive().array(),
    luthierIds: z.number().int().positive().array(),
    pendingGuitars: z
      .object({
        revisionId: z.number().int().positive(),
        isPrimary: z.boolean(),
      })
      .array(),
    brandRevisionIds: z.number().int().positive().array(),
    luthierRevisionIds: z.number().int().positive().array(),
  })
  .superRefine((values, ctx) => {
    if (
      [...values.guitars, ...values.pendingGuitars].filter(
        (guitar) => guitar.isPrimary,
      ).length > 1
    )
      ctx.addIssue({
        code: 'custom',
        path: ['guitars'],
        message: 'Only one guitar can be primary.',
      });
    const collections = [
      { key: 'guitars', ids: values.guitars.map((guitar) => guitar.guitarId) },
      { key: 'brandIds', ids: values.brandIds },
      { key: 'luthierIds', ids: values.luthierIds },
    ];
    for (const { key, ids } of collections)
      if (new Set(ids).size !== ids.length)
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'Each entry can only be linked once.',
        });
  });

export type Values = z.infer<typeof formSchema>;
export type FormProps = EntityFormProps<Guitarist, GuitaristRevision>;

export function revisionInput(values: Values) {
  return {
    ...values,
    websites: values.websites.map(({ url }) => url),
  };
}
