import { z } from 'zod';

import type { EditorMode, EntityFormProps } from '@/types/entities';
import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';
import { pickupExcerptSchema } from '@/types/pickup';
import { createRevisionContentSchema } from '@/types/revisions';

import { guitarFieldLabels } from '../constants/field-labels';
import { guitarMaterialFields } from '../constants/material-fields';

import type { Guitar } from './guitar';
import type { GuitarRevision } from './revisions';
import {
  bodyConstructionSchema,
  FingerboardRadiusType,
  fingerboardRadiusTypeSchema,
  GuitarType,
  neckJointSchema,
  pickupPositionSchema,
  MAXIMUM_SPECIFICATION_COUNT,
  MINIMUM_DIMENSION_MM,
  MAXIMUM_DIMENSION_MM,
  MINIMUM_TUNER_GEAR_RATIO,
  MAXIMUM_TUNER_GEAR_RATIO,
} from './specifications';

function relationshipSearch(label: string) {
  return z.string().max(100, `${label} name must be at most 100 characters`);
}

function specificationCount(label: string, minimum: number) {
  return z
    .number()
    .int(`${label} must be a whole number`)
    .min(minimum, `${label} must be at least ${minimum}`)
    .max(
      MAXIMUM_SPECIFICATION_COUNT,
      `${label} must not exceed ${MAXIMUM_SPECIFICATION_COUNT}`,
    )
    .nullable();
}

function dimension(
  label: string,
  maximum = MAXIMUM_DIMENSION_MM,
  precision = MINIMUM_DIMENSION_MM,
) {
  return z
    .number()
    .min(precision, `${label} must be at least ${precision}`)
    .max(maximum, `${label} must not exceed ${maximum}`)
    .multipleOf(precision, `${label} has too many decimal places`)
    .nullable();
}

const materialId = z.number().int().positive().nullable();
const installationSchema = z
  .object({
    pickupId: materialId,
    pickup: pickupExcerptSchema.nullable(),
    pickupText: z
      .string()
      .max(100, 'Pickup text must be at most 100 characters')
      .nullable(),
    position: pickupPositionSchema.nullable(),
  })
  .superRefine((installation, context) => {
    const linked = installation.pickupId !== null;
    const text = Boolean(installation.pickupText?.trim());
    if (linked === text)
      context.addIssue({
        code: 'custom',
        path: ['pickupText'],
        message: linked
          ? 'Select a pickup or enter pickup text, not both'
          : 'Please select a pickup or enter pickup text',
      });
  });

const common = createRevisionContentSchema(guitarFieldLabels).extend({
  brandId: materialId,
  brandSearch: relationshipSearch(guitarFieldLabels.brand),
  luthierId: materialId,
  luthierSearch: relationshipSearch(guitarFieldLabels.luthier),
  pickups: z.array(installationSchema),
  stringSet: relationshipOptionSchema.nullable(),
  countryId: z.string().nullable(),
  guitarBodyShapeId: materialId,
  numberOfStrings: specificationCount(guitarFieldLabels.numberOfStrings, 1),
  numberOfFrets: specificationCount(guitarFieldLabels.numberOfFrets, 0),
  scaleLength: dimension(guitarFieldLabels.scaleLength),
  isLeftHanded: z.boolean().nullable(),
  weightGrams: specificationCount(guitarFieldLabels.weightGrams, 1),
  fingerboardMaterialId: materialId,
  fingerboardMaterialConstructionGradeId: materialId,
  neckMaterialId: materialId,
  neckMaterialConstructionGradeId: materialId,
  bindingMaterialId: materialId,
  nutMaterialId: materialId,
  bridgeMaterialId: materialId,
  bridgeMaterialConstructionGradeId: materialId,
  saddleMaterialId: materialId,
  nutWidthMm: dimension(guitarFieldLabels.nutWidthMm),
  neckJoint: neckJointSchema.nullable(),
  fingerboardRadiusType: fingerboardRadiusTypeSchema.nullable(),
  fingerboardRadiusMm: dimension(guitarFieldLabels.fingerboardRadiusMm),
  fingerboardEndRadiusMm: dimension(guitarFieldLabels.fingerboardEndRadiusMm),
  lockingTuners: z.boolean().nullable(),
  tunerGearRatio: dimension(
    guitarFieldLabels.tunerGearRatio,
    MAXIMUM_TUNER_GEAR_RATIO,
    MINIMUM_TUNER_GEAR_RATIO,
  ),
  hasOnboardPreamp: z.boolean().nullable(),
  supportsCoilSplitting: z.boolean().nullable(),
  supportsCoilTapping: z.boolean().nullable(),
});
const resonant = {
  guitarBracingTypeId: materialId,
  topMaterialId: materialId,
  topMaterialConstructionGradeId: materialId,
  backMaterialId: materialId,
  backMaterialConstructionGradeId: materialId,
  sidesMaterialId: materialId,
  sidesMaterialConstructionGradeId: materialId,
};
const acoustic = {
  bridgePinMaterialId: materialId,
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
  bodyMaterialId: z.null(),
  bodyConstruction: z.null(),
};
export const formSchema = z
  .discriminatedUnion(
    'guitarType',
    [
      common.extend({
        ...acousticFields,
        guitarType: z.literal(GuitarType.Acoustic),
      }),
      common.extend({
        ...acousticFields,
        guitarType: z.literal(GuitarType.Classical),
      }),
      common.extend({
        ...inapplicable(resonant),
        ...inapplicable(acoustic),
        ...electric,
        bodyMaterialId: materialId,
        bodyConstruction: z.null(),
        guitarType: z.literal(GuitarType.SolidBodyElectric),
      }),
      common.extend({
        ...resonant,
        ...inapplicable(acoustic),
        ...electric,
        bodyMaterialId: z.null(),
        bodyConstruction: bodyConstructionSchema.nullable(),
        guitarType: z.literal(GuitarType.HollowOrSemiHollowElectric),
      }),
    ],
    { error: 'Please select a guitar type' },
  )
  .superRefine((values, context) => {
    for (const field of guitarMaterialFields) {
      if (
        'requires' in field &&
        values[`${field.key}Id`] !== null &&
        values[field.requires] === null
      )
        context.addIssue({
          code: 'custom',
          path: [`${field.key}Id`],
          message: `${guitarFieldLabels[field.key]} requires a material`,
        });
    }
    if (
      values.guitarType === GuitarType.HollowOrSemiHollowElectric &&
      values.bodyConstruction === null
    )
      context.addIssue({
        code: 'custom',
        path: ['bodyConstruction'],
        message: 'Please select a body construction',
      });
    if (
      (values.fingerboardRadiusType === FingerboardRadiusType.Constant ||
        values.fingerboardRadiusType === FingerboardRadiusType.Compound) &&
      values.fingerboardRadiusMm === null
    )
      context.addIssue({
        code: 'custom',
        path: ['fingerboardRadiusMm'],
        message: 'Please enter a fingerboard radius',
      });
    if (
      values.fingerboardRadiusType === FingerboardRadiusType.Compound &&
      values.fingerboardEndRadiusMm === null
    )
      context.addIssue({
        code: 'custom',
        path: ['fingerboardEndRadiusMm'],
        message: 'Please enter a fingerboard end radius',
      });
  });

export type Values = z.infer<typeof formSchema>;
export type Mode = EditorMode;
export type FormProps = EntityFormProps<Guitar, GuitarRevision>;

export function guitarInput(values: Values) {
  const {
    guitarType,
    guitarBracingTypeId,
    topMaterialId,
    topMaterialConstructionGradeId,
    backMaterialId,
    backMaterialConstructionGradeId,
    sidesMaterialId,
    sidesMaterialConstructionGradeId,
    bridgePinMaterialId,
    bodyMaterialId,
    bodyConstruction,
    hasVibrato,
    bridgeStringLocking,
    nutStringLocking,
  } = values;
  const input = {
    name: values.name,
    comment: values.comment,
    description: values.description,
    brandId: values.brandId,
    luthierId: values.luthierId,
    countryId: values.countryId,
    guitarBodyShapeId: values.guitarBodyShapeId,
    numberOfStrings: values.numberOfStrings,
    numberOfFrets: values.numberOfFrets,
    scaleLength: values.scaleLength,
    isLeftHanded: values.isLeftHanded,
    weightGrams: values.weightGrams,
    fingerboardMaterialId: values.fingerboardMaterialId,
    fingerboardMaterialConstructionGradeId:
      values.fingerboardMaterialConstructionGradeId,
    neckMaterialId: values.neckMaterialId,
    neckMaterialConstructionGradeId: values.neckMaterialConstructionGradeId,
    bindingMaterialId: values.bindingMaterialId,
    nutMaterialId: values.nutMaterialId,
    bridgeMaterialId: values.bridgeMaterialId,
    bridgeMaterialConstructionGradeId: values.bridgeMaterialConstructionGradeId,
    saddleMaterialId: values.saddleMaterialId,
    nutWidthMm: values.nutWidthMm,
    neckJoint: values.neckJoint,
    fingerboardRadiusType: values.fingerboardRadiusType,
    fingerboardRadiusMm: values.fingerboardRadiusMm,
    fingerboardEndRadiusMm: values.fingerboardEndRadiusMm,
    lockingTuners: values.lockingTuners,
    tunerGearRatio: values.tunerGearRatio,
    hasOnboardPreamp: values.hasOnboardPreamp,
    supportsCoilSplitting: values.supportsCoilSplitting,
    supportsCoilTapping: values.supportsCoilTapping,
    stringSetId: values.stringSet?.id ?? null,
    pickups: values.pickups.map(({ pickupId, pickupText, position }) => ({
      pickupId,
      pickupText: pickupText?.trim() || null,
      position,
    })),
  };
  const resonantInput = {
    guitarBracingTypeId,
    topMaterialId,
    topMaterialConstructionGradeId,
    backMaterialId,
    backMaterialConstructionGradeId,
    sidesMaterialId,
    sidesMaterialConstructionGradeId,
  };
  const electricInput = {
    hasVibrato,
    bridgeStringLocking,
    nutStringLocking,
  };
  const acousticInput = {
    bridgePinMaterialId,
  };
  switch (guitarType) {
    case GuitarType.Acoustic:
      return {
        ...input,
        ...resonantInput,
        ...acousticInput,
        guitarType: GuitarType.Acoustic,
      };
    case GuitarType.Classical:
      return {
        ...input,
        ...resonantInput,
        ...acousticInput,
        guitarType,
      };
    case GuitarType.SolidBodyElectric:
      return { ...input, ...electricInput, guitarType, bodyMaterialId };
    case GuitarType.HollowOrSemiHollowElectric:
      return {
        ...input,
        ...resonantInput,
        ...electricInput,
        guitarType,
        bodyConstruction,
      };
  }
}

export type GuitarInput = ReturnType<typeof guitarInput>;
