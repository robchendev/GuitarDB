import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';
import type { EntityFormProps } from '@/types/entities';
import {
  createRevisionContentSchema,
  revisionMetadataSchema,
} from '@/types/revisions';
import { stringSetExcerptSchema } from '@/types/string-set';

export const stringSetFieldLabels = {
  name: 'Model',
  description: 'Description',
  comment: 'Edit summary',
  brand: 'Brand',
  wrapMaterial: 'Wrap material',
  gauge: 'Gauge',
};

export const stringSetSchema = stringSetExcerptSchema.extend({
  description: z.string().nullable(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
});
export type StringSet = z.infer<typeof stringSetSchema>;

export const stringSetRevisionSchema = stringSetSchema.extend({
  ...revisionMetadataSchema.shape,
  stringSetId: z.number().int().positive().nullable(),
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  createdById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
});
export type StringSetRevision = z.infer<typeof stringSetRevisionSchema>;

const change = <T>(schema: z.ZodType<T>) =>
  z.object({ old: schema.nullable(), new: schema.nullable() });

export const stringSetDiffSchema = z.object({
  entityId: z.number().int(),
  rowVersion: z.number().int().nonnegative(),
  changes: z.object({
    id: change(z.number().int()),
    version: change(z.number().int()),
    createdAt: change(z.string()),
    createdBy: change(z.string()),
    comment: change(z.string()),
    name: change(z.string()).optional(),
    description: change(z.string()).optional(),
    brand: change(relationshipOptionSchema).optional(),
    wrapMaterial: change(z.string()).optional(),
    gauge: change(z.string()).optional(),
  }),
});
export type StringSetDiff = z.infer<typeof stringSetDiffSchema>;

export const stringSetFormSchema = createRevisionContentSchema(
  stringSetFieldLabels,
).extend({
  brand: relationshipOptionSchema
    .nullable()
    .refine((value): boolean => value !== null, 'Select a brand.'),
  wrapMaterial: z.string().trim().min(1, 'Enter the wrap material.').max(100),
  gauge: z.string().trim().min(1, 'Enter the gauge.').max(50),
});

export type StringSetValues = z.infer<typeof stringSetFormSchema>;
export type StringSetFormProps = EntityFormProps<StringSet, StringSetRevision>;

export function stringSetInput({ brand, ...values }: StringSetValues) {
  return { ...values, brandId: brand?.id ?? null };
}
