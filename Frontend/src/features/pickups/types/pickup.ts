import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';
import type { EntityFormProps } from '@/types/entities';
import {
  PickupSensingTechnology,
  magneticCoilConstructionSchema,
  pickupExcerptSchema,
  pickupPowerRequirementSchema,
  pickupSensingTechnologiesSchema,
} from '@/types/pickup';
import {
  createRevisionContentSchema,
  revisionSnapshotMetadataSchema,
} from '@/types/revisions';

export const pickupFieldLabels = {
  name: 'Model',
  comment: 'Edit summary',
  description: 'Description',
  brand: 'Brand',
  sensingTechnologies: 'Sensing technologies',
  magneticCoilConstruction: 'Magnetic coil construction',
  powerRequirement: 'Power requirement',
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
    sensingTechnologies: change(pickupSensingTechnologiesSchema).optional(),
    magneticCoilConstruction: change(magneticCoilConstructionSchema).optional(),
    powerRequirement: change(pickupPowerRequirementSchema).optional(),
  }),
});
export type PickupDiff = z.infer<typeof pickupDiffSchema>;

export const pickupFormSchema = createRevisionContentSchema(pickupFieldLabels)
  .extend({
    brand: relationshipOptionSchema.nullable(),
    sensingTechnologies: pickupSensingTechnologiesSchema,
    magneticCoilConstruction: magneticCoilConstructionSchema.nullable(),
    powerRequirement: pickupPowerRequirementSchema.nullable(),
  })
  .refine(
    ({ sensingTechnologies, magneticCoilConstruction }) =>
      magneticCoilConstruction === null ||
      sensingTechnologies?.includes(PickupSensingTechnology.Magnetic),
    {
      path: ['magneticCoilConstruction'],
      message: 'Magnetic coil construction requires magnetic sensing.',
    },
  );

export type PickupValues = z.infer<typeof pickupFormSchema>;
export type PickupFormProps = EntityFormProps<Pickup, PickupRevision>;

export function pickupInput({ name, comment, brand, ...values }: PickupValues) {
  return {
    name,
    comment,
    ...values,
    brandId: brand?.id ?? null,
  };
}
