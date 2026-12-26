import { z } from 'zod';

import { catalogExcerptSchema } from '@/types/catalog';
import { pickupExcerptSchema } from '@/types/pickup';
import { stringSetExcerptSchema } from '@/types/string-set';
import { tunerMachineHeadExcerptSchema } from '@/types/tuner-machine-head';

import {
  bodyConstructionSchema,
  fingerboardRadiusTypeSchema,
  GuitarType,
  neckJointSchema,
  pickupPositionSchema,
  MINIMUM_DIMENSION_MM,
  MAXIMUM_DIMENSION_MM,
  MINIMUM_TUNER_GEAR_RATIO,
  MAXIMUM_TUNER_GEAR_RATIO,
} from './specifications';

export const pickupInstallationSchema = z.object({
  ordinal: z.number().int().nonnegative(),
  pickup: pickupExcerptSchema.nullable(),
  pickupText: z.string().nullable(),
  position: pickupPositionSchema.nullable(),
});
export type PickupInstallation = z.infer<typeof pickupInstallationSchema>;

const material = catalogExcerptSchema.nullable();
const dimension = z
  .number()
  .min(MINIMUM_DIMENSION_MM)
  .max(MAXIMUM_DIMENSION_MM)
  .nullable();
const common = z.object({
  id: z.number().int().positive(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
  name: z.string(),
  description: z.string().nullable(),
  brand: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  luthier: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
  guitarBodyShape: material,
  numberOfStrings: z.number().int().positive().nullable(),
  numberOfFrets: z.number().int().nonnegative().nullable(),
  scaleLength: dimension,
  isLeftHanded: z.boolean().nullable(),
  weightGrams: z.number().int().positive().nullable(),
  pickups: z.array(pickupInstallationSchema),
  stringSet: stringSetExcerptSchema.nullable(),
  tunerMachineHead: tunerMachineHeadExcerptSchema.nullable(),
  fingerboardMaterial: material,
  fingerboardMaterialConstructionGrade: material,
  neckMaterial: material,
  neckMaterialConstructionGrade: material,
  bindingMaterial: material,
  nutMaterial: material,
  bridgeMaterial: material,
  bridgeMaterialConstructionGrade: material,
  saddleMaterial: material,
  nutWidthMm: dimension,
  neckJoint: neckJointSchema.nullable(),
  fingerboardRadiusType: fingerboardRadiusTypeSchema.nullable(),
  fingerboardRadiusMm: dimension,
  fingerboardEndRadiusMm: dimension,
  lockingTuners: z.boolean().nullable(),
  tunerGearRatio: z
    .number()
    .min(MINIMUM_TUNER_GEAR_RATIO)
    .max(MAXIMUM_TUNER_GEAR_RATIO)
    .nullable(),
  hasOnboardPreamp: z.boolean().nullable(),
  supportsCoilSplitting: z.boolean().nullable(),
  supportsCoilTapping: z.boolean().nullable(),
});

const resonant = {
  guitarBracingType: material,
  topMaterial: material,
  topMaterialConstructionGrade: material,
  backMaterial: material,
  backMaterialConstructionGrade: material,
  sidesMaterial: material,
  sidesMaterialConstructionGrade: material,
};
const acoustic = {
  bridgePinMaterial: material,
};
const electric = {
  hasVibrato: z.boolean().nullable(),
  bridgeStringLocking: z.boolean().nullable(),
  nutStringLocking: z.boolean().nullable(),
};

function inapplicable<T extends Record<string, z.ZodType>>(fields: T) {
  return Object.fromEntries(
    Object.keys(fields).map((key) => [key, z.null()]),
  ) as { [Key in keyof T]: z.ZodNull };
}

const acousticFields = {
  ...resonant,
  ...acoustic,
  ...inapplicable(electric),
  bodyMaterial: z.null(),
  bodyConstruction: z.null(),
};
export const acousticGuitarSchema = common.extend({
  ...acousticFields,
  guitarType: z.literal(GuitarType.Acoustic),
});
export const classicalGuitarSchema = common.extend({
  ...acousticFields,
  guitarType: z.literal(GuitarType.Classical),
});
export const solidBodyGuitarSchema = common.extend({
  ...inapplicable(resonant),
  ...inapplicable(acoustic),
  ...electric,
  bodyMaterial: material,
  bodyConstruction: z.null(),
  guitarType: z.literal(GuitarType.SolidBodyElectric),
});
export const hollowBodyGuitarSchema = common.extend({
  ...resonant,
  ...inapplicable(acoustic),
  ...electric,
  bodyMaterial: z.null(),
  bodyConstruction: bodyConstructionSchema.nullable(),
  guitarType: z.literal(GuitarType.HollowOrSemiHollowElectric),
});

export const guitarVariants = [
  acousticGuitarSchema,
  classicalGuitarSchema,
  solidBodyGuitarSchema,
  hollowBodyGuitarSchema,
] as const;
export const guitarSchema = z.discriminatedUnion('guitarType', guitarVariants);
export type Guitar = z.infer<typeof guitarSchema>;

export const guitarDirectorySchema = z.discriminatedUnion('guitarType', [
  acousticGuitarSchema.extend({ votes: z.number().int().nonnegative() }),
  classicalGuitarSchema.extend({ votes: z.number().int().nonnegative() }),
  solidBodyGuitarSchema.extend({ votes: z.number().int().nonnegative() }),
  hollowBodyGuitarSchema.extend({ votes: z.number().int().nonnegative() }),
]);
export type GuitarDirectory = z.infer<typeof guitarDirectorySchema>;
