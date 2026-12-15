import { z } from 'zod';

import type { EditorMode, EntityFormProps } from '@/types/entities';
import { relationshipOptionSchema } from '@/lib/entities/get-lookup-options';
import { pickupExcerptSchema } from '@/types/pickup';
import { createRevisionContentSchema } from '@/types/revisions';

import { guitarFieldLabels } from '../constants/field-labels';
import { guitarMaterialFields } from '../constants/material-fields';

import type { Guitar } from './guitar';
import type { GuitarRevision } from './revisions';

function relationshipSearch(label: string) {
  return z.string().max(100, `${label} name must be at most 100 characters`);
}

function specificationCount(label: string, minimum: number) {
  return z
    .number()
    .int(`${label} must be a whole number`)
    .min(minimum, `${label} must be at least ${minimum}`)
    .max(2_147_483_647, `${label} must not exceed 2147483647`)
    .nullable();
}

export const formSchema = createRevisionContentSchema(guitarFieldLabels)
  .extend({
    brandId: z.number().int().positive().nullable(),
    brandSearch: relationshipSearch(guitarFieldLabels.brand),
    luthierId: z.number().int().positive().nullable(),
    luthierSearch: relationshipSearch(guitarFieldLabels.luthier),
    pickups: z.array(pickupExcerptSchema),
    stringSet: relationshipOptionSchema.nullable(),
    countryId: z.string().nullable(),
    guitarTypeId: z.number().int().positive().nullable(),
    guitarBodyShapeId: z.number().int().positive().nullable(),
    guitarBracingTypeId: z.number().int().positive().nullable(),
    numberOfStrings: specificationCount(guitarFieldLabels.numberOfStrings, 1),
    numberOfFrets: specificationCount(guitarFieldLabels.numberOfFrets, 0),
    scaleLength: z
      .number()
      .min(0.001, `${guitarFieldLabels.scaleLength} must be at least 0.001`)
      .max(
        9999.999,
        `${guitarFieldLabels.scaleLength} must not exceed 9999.999`,
      )
      .multipleOf(
        0.001,
        `${guitarFieldLabels.scaleLength} must have at most 3 decimal places`,
      )
      .nullable(),
    isLeftHanded: z.boolean().nullable(),
    weightGrams: specificationCount(guitarFieldLabels.weightGrams, 1),
    fingerboardMaterialId: z.number().int().positive().nullable(),
    fingerboardMaterialConstructionId: z.number().int().positive().nullable(),
    fingerboardMaterialGradeId: z.number().int().positive().nullable(),
    neckMaterialId: z.number().int().positive().nullable(),
    neckMaterialConstructionId: z.number().int().positive().nullable(),
    neckMaterialGradeId: z.number().int().positive().nullable(),
    topMaterialId: z.number().int().positive().nullable(),
    topMaterialConstructionId: z.number().int().positive().nullable(),
    topMaterialGradeId: z.number().int().positive().nullable(),
    backMaterialId: z.number().int().positive().nullable(),
    backMaterialConstructionId: z.number().int().positive().nullable(),
    backMaterialGradeId: z.number().int().positive().nullable(),
    sidesMaterialId: z.number().int().positive().nullable(),
    sidesMaterialConstructionId: z.number().int().positive().nullable(),
    sidesMaterialGradeId: z.number().int().positive().nullable(),
    bridgeMaterialId: z.number().int().positive().nullable(),
    bridgeMaterialConstructionId: z.number().int().positive().nullable(),
    bridgeMaterialGradeId: z.number().int().positive().nullable(),
    bindingMaterialId: z.number().int().positive().nullable(),
    saddleMaterialId: z.number().int().positive().nullable(),
    nutMaterialId: z.number().int().positive().nullable(),
    bridgePinMaterialId: z.number().int().positive().nullable(),
  })
  .superRefine((values, context) => {
    for (const field of guitarMaterialFields) {
      if (
        'requires' in field &&
        values[`${field.key}Id`] !== null &&
        values[field.requires] === null
      ) {
        context.addIssue({
          code: 'custom',
          path: [`${field.key}Id`],
          message: `${guitarFieldLabels[field.key]} requires a material`,
        });
      }
    }
  });

export type Values = z.infer<typeof formSchema>;

export type Mode = EditorMode;

export type FormProps = EntityFormProps<Guitar, GuitarRevision>;
