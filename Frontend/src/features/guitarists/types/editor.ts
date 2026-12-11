import { z } from 'zod';

import type { EntityFormProps } from '@/types/entities';
import { createRevisionContentSchema } from '@/types/revisions';
import { isExternalLink } from '@/utils/external-link';

import { guitaristFieldLabels } from '../constants/field-labels';
import { streamingPlatforms } from '../constants/streaming-platforms';

import type { Guitarist } from './guitarist';
import { genderSchema } from './guitarist';
import type { GuitaristRevision } from './revisions';

const externalUrlSchema = z.string().refine(isExternalLink, {
  message:
    'Use a full HTTP or HTTPS URL (up to 2048 characters) without credentials, whitespace or backslashes.',
});

const calendarDate = z.iso
  .date()
  .refine((value) => value >= '0001-01-01', 'Use a year from 0001 to 9999.')
  .nullable();
const relationshipDates = z.object({
  startDate: calendarDate,
  endDate: calendarDate,
});

export const formSchema = createRevisionContentSchema(guitaristFieldLabels)
  .extend({
    countryId: z.string().length(2).nullable(),
    gender: genderSchema,
    websites: z.object({ url: externalUrlSchema }).array().max(10),
    platforms: z
      .object({
        platform: z.enum(streamingPlatforms),
        url: externalUrlSchema,
      })
      .array()
      .max(100),
    guitars: relationshipDates
      .extend({
        guitarId: z.number().int().positive(),
        isPrimary: z.boolean(),
      })
      .array(),
    brands: relationshipDates
      .extend({ brandId: z.number().int().positive() })
      .array(),
    luthiers: relationshipDates
      .extend({ luthierId: z.number().int().positive() })
      .array(),
    pendingGuitars: relationshipDates
      .extend({
        revisionId: z.number().int().positive(),
        isPrimary: z.boolean(),
      })
      .array(),
    pendingBrands: relationshipDates
      .extend({ revisionId: z.number().int().positive() })
      .array(),
    pendingLuthiers: relationshipDates
      .extend({ revisionId: z.number().int().positive() })
      .array(),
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
      {
        key: 'guitars',
        links: values.guitars,
        ids: values.guitars.map((guitar) => guitar.guitarId),
      },
      {
        key: 'brands',
        links: values.brands,
        ids: values.brands.map((brand) => brand.brandId),
      },
      {
        key: 'luthiers',
        links: values.luthiers,
        ids: values.luthiers.map((luthier) => luthier.luthierId),
      },
      {
        key: 'pendingGuitars',
        links: values.pendingGuitars,
        ids: values.pendingGuitars.map((guitar) => guitar.revisionId),
      },
      {
        key: 'pendingBrands',
        links: values.pendingBrands,
        ids: values.pendingBrands.map((brand) => brand.revisionId),
      },
      {
        key: 'pendingLuthiers',
        links: values.pendingLuthiers,
        ids: values.pendingLuthiers.map((luthier) => luthier.revisionId),
      },
    ];
    for (const { key, ids, links } of collections) {
      if (new Set(ids).size !== ids.length)
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'Each entry can only be linked once.',
        });
      if (
        links.some(
          ({ startDate, endDate }) =>
            startDate !== null && endDate !== null && startDate > endDate,
        )
      )
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message:
            "A relationship's end date must be on or after its start date.",
        });
    }
  });

export type Values = z.infer<typeof formSchema>;
export type FormProps = EntityFormProps<Guitarist, GuitaristRevision>;

export function revisionInput(values: Values) {
  return {
    ...values,
    websites: values.websites.map(({ url }) => url),
  };
}
