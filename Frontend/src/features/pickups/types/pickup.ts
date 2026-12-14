import { z } from 'zod';

import type { EntityFormProps } from '@/types/entities';
import { pickupExcerptSchema, pickupTypeSchema } from '@/types/pickup';
import {
  createRevisionContentSchema,
  revisionMetadataSchema,
} from '@/types/revisions';

export const pickupFieldLabels = {
  name: 'Model',
  description: 'Description',
  comment: 'Edit summary',
  maker: 'Maker',
  type: 'Pickup type',
};

export const pickupSchema = pickupExcerptSchema.extend({
  description: z.string().nullable(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
});
export type Pickup = z.infer<typeof pickupSchema>;

export const pickupRevisionSchema = pickupSchema.extend({
  ...revisionMetadataSchema.shape,
  pickupId: z.number().int().positive().nullable(),
  type: pickupTypeSchema.nullable(),
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  createdById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
});
export type PickupRevision = z.infer<typeof pickupRevisionSchema>;

const change = <T>(schema: z.ZodType<T>) =>
  z.object({ old: schema.nullable(), new: schema.nullable() });

export const pickupDiffSchema = z.object({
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
    maker: change(z.string()).optional(),
    type: change(pickupTypeSchema).optional(),
  }),
});
export type PickupDiff = z.infer<typeof pickupDiffSchema>;

export const pickupFormSchema = createRevisionContentSchema(
  pickupFieldLabels,
).extend({
  maker: z.string().trim().min(1, 'Enter a maker.').max(100),
  type: z
    .union([pickupTypeSchema, z.literal('')])
    .refine((type): boolean => type !== '', 'Select a pickup type.'),
});

export type PickupValues = z.infer<typeof pickupFormSchema>;
export type PickupFormProps = EntityFormProps<Pickup, PickupRevision>;

export function pickupInput(values: PickupValues) {
  return {
    ...values,
    type: values.type === '' ? null : values.type,
  };
}
