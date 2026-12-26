import { z } from 'zod';

import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';

export const PickupSensingTechnology = {
  Magnetic: 1,
  Piezo: 2,
  Microphone: 3,
} as const;
export const pickupSensingTechnologySchema = z.enum(PickupSensingTechnology);
export type PickupSensingTechnology = z.infer<
  typeof pickupSensingTechnologySchema
>;

export const MagneticCoilConstruction = {
  SingleCoil: 1,
  Humbucker: 2,
  StackedHumCancelling: 3,
} as const;
export const magneticCoilConstructionSchema = z.enum(MagneticCoilConstruction);
export type MagneticCoilConstruction = z.infer<
  typeof magneticCoilConstructionSchema
>;

export const PickupPowerRequirement = { Passive: 1, Active: 2 } as const;
export const pickupPowerRequirementSchema = z.enum(PickupPowerRequirement);
export type PickupPowerRequirement = z.infer<
  typeof pickupPowerRequirementSchema
>;

export const PICKUP_SENSING_TECHNOLOGY_LABELS: Record<
  PickupSensingTechnology,
  string
> = {
  [PickupSensingTechnology.Magnetic]: 'Magnetic',
  [PickupSensingTechnology.Piezo]: 'Piezo',
  [PickupSensingTechnology.Microphone]: 'Microphone',
};
export const MAGNETIC_COIL_CONSTRUCTION_LABELS: Record<
  MagneticCoilConstruction,
  string
> = {
  [MagneticCoilConstruction.SingleCoil]: 'Single coil',
  [MagneticCoilConstruction.Humbucker]: 'Humbucker',
  [MagneticCoilConstruction.StackedHumCancelling]: 'Stacked hum-cancelling',
};
export const PICKUP_POWER_REQUIREMENT_LABELS: Record<
  PickupPowerRequirement,
  string
> = {
  [PickupPowerRequirement.Passive]: 'Passive',
  [PickupPowerRequirement.Active]: 'Active',
};

export const pickupSensingTechnologiesSchema = z
  .array(pickupSensingTechnologySchema)
  .min(1, 'Select at least one sensing technology.')
  .refine(
    (technologies) => new Set(technologies).size === technologies.length,
    'Sensing technologies must be unique.',
  )
  .nullable();

export const pickupExcerptSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  brand: relationshipOptionSchema.nullable(),
  sensingTechnologies: pickupSensingTechnologiesSchema,
  magneticCoilConstruction: magneticCoilConstructionSchema.nullable(),
  powerRequirement: pickupPowerRequirementSchema.nullable(),
});

export type PickupExcerpt = z.infer<typeof pickupExcerptSchema>;

export function pickupLabel(pickup: PickupExcerpt) {
  const technologies = pickup.sensingTechnologies
    ?.map((technology) => PICKUP_SENSING_TECHNOLOGY_LABELS[technology])
    .join(' + ');
  return `${pickup.brand ? `${pickup.brand.name} ` : ''}${pickup.name}${technologies ? ` (${technologies})` : ''}`;
}
