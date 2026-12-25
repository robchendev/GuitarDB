import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';
import type { EntityFormProps } from '@/types/entities';
import { pickupExcerptSchema, pickupTypeSchema } from '@/types/pickup';
import {
  createRevisionContentSchema,
  revisionSnapshotMetadataSchema,
} from '@/types/revisions';

export const pickupFieldLabels = {
  name: 'Model',
  comment: 'Edit summary',
  description: 'Description',
  brand: 'Brand',
  type: 'Pickup type',
};

export const pickupSchema = pickupExcerptSchema.extend({
  description: z.string().nullable(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
});
export type Pickup = z.infer<typeof pickupSchema>;

export const pickupRevisionSchema = pickupSchema.extend({
  ...revisionSnapshotMetadataSchema.shape,
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  pickupId: z.number().int().positive().nullable(),
  createdById: z.number().int().nullable(),
  updatedById: z.number().int().nullable(),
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
    brand: change(relationshipOptionSchema).optional(),
    type: change(pickupTypeSchema).optional(),
  }),
});
export type PickupDiff = z.infer<typeof pickupDiffSchema>;

export const pickupFormSchema = createRevisionContentSchema(
  pickupFieldLabels,
).extend({
  brand: relationshipOptionSchema.nullable(),
  type: z.union([pickupTypeSchema, z.literal('')]),
});

export type PickupValues = z.infer<typeof pickupFormSchema>;
export type PickupFormProps = EntityFormProps<Pickup, PickupRevision>;

export function pickupInput({ name, comment, brand, ...values }: PickupValues) {
  return {
    name,
    comment,
    ...values,
    brandId: brand?.id ?? null,
    type: values.type === '' ? null : values.type,
  };
}
