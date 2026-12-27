import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';
import type { EntityFormProps } from '@/types/entities';
import {
  createRevisionContentSchema,
  revisionSnapshotMetadataSchema,
} from '@/types/revisions';
import { tunerMachineHeadExcerptSchema } from '@/types/tuner-machine-head';

export const tunerMachineHeadFieldLabels = {
  name: 'Model',
  comment: 'Edit summary',
  description: 'Description',
  brand: 'Brand',
};

export const tunerMachineHeadSchema = tunerMachineHeadExcerptSchema.extend({
  description: z.string().nullable(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
});
export type TunerMachineHead = z.infer<typeof tunerMachineHeadSchema>;

export const tunerMachineHeadRevisionSchema = tunerMachineHeadSchema.extend({
  ...revisionSnapshotMetadataSchema.shape,
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  tunerMachineHeadId: z.number().int().positive().nullable(),
  createdById: z.number().int().nullable(),
  updatedById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
});
export type TunerMachineHeadRevision = z.infer<
  typeof tunerMachineHeadRevisionSchema
>;

const change = <T>(schema: z.ZodType<T>) =>
  z.object({ old: schema.nullable(), new: schema.nullable() });

export const tunerMachineHeadDiffSchema = z.object({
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
  }),
});
export type TunerMachineHeadDiff = z.infer<typeof tunerMachineHeadDiffSchema>;

export const tunerMachineHeadFormSchema = createRevisionContentSchema(
  tunerMachineHeadFieldLabels,
).extend({
  brand: relationshipOptionSchema.nullable(),
});

export type TunerMachineHeadValues = z.infer<typeof tunerMachineHeadFormSchema>;
export type TunerMachineHeadFormProps = EntityFormProps<
  TunerMachineHead,
  TunerMachineHeadRevision
>;

export function tunerMachineHeadInput({
  brand,
  ...values
}: TunerMachineHeadValues) {
  return { ...values, brandId: brand?.id ?? null };
}
