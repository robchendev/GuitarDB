import { z } from 'zod';

import { catalogExcerptSchema } from '@/types/catalog';
import { pickupExcerptSchema } from '@/types/pickup';
import { stringSetExcerptSchema } from '@/types/string-set';

export const guitarSchema = z.object({
  id: z.number().int().positive(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
  name: z.string(),
  description: z.string().nullable(),
  brand: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  luthier: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  country: z.object({ id: z.string(), name: z.string() }).nullable(),
  guitarType: catalogExcerptSchema.nullable(),
  guitarBodyShape: catalogExcerptSchema.nullable(),
  guitarBracingType: catalogExcerptSchema.nullable(),
  numberOfStrings: z.number().int().positive().nullable(),
  numberOfFrets: z.number().int().nonnegative().nullable(),
  scaleLength: z.number().min(0.001).max(9999.999).nullable(),
  isLeftHanded: z.boolean().nullable(),
  weightGrams: z.number().int().positive().nullable(),
  pickups: z.array(pickupExcerptSchema).optional(),
  stringSet: stringSetExcerptSchema.nullable().optional(),
  fingerboardMaterial: catalogExcerptSchema.nullable(),
  fingerboardMaterialConstructionGrade: catalogExcerptSchema.nullable(),
  neckMaterial: catalogExcerptSchema.nullable(),
  neckMaterialConstructionGrade: catalogExcerptSchema.nullable(),
  topMaterial: catalogExcerptSchema.nullable(),
  topMaterialConstructionGrade: catalogExcerptSchema.nullable(),
  backMaterial: catalogExcerptSchema.nullable(),
  backMaterialConstructionGrade: catalogExcerptSchema.nullable(),
  sidesMaterial: catalogExcerptSchema.nullable(),
  sidesMaterialConstructionGrade: catalogExcerptSchema.nullable(),
  bridgeMaterial: catalogExcerptSchema.nullable(),
  bridgeMaterialConstructionGrade: catalogExcerptSchema.nullable(),
  bindingMaterial: catalogExcerptSchema.nullable(),
  saddleMaterial: catalogExcerptSchema.nullable(),
  nutMaterial: catalogExcerptSchema.nullable(),
  bridgePinMaterial: catalogExcerptSchema.nullable(),
});

export type Guitar = z.infer<typeof guitarSchema>;

export const guitarDirectorySchema = guitarSchema.extend({
  votes: z.number().int().nonnegative(),
});

export type GuitarDirectory = z.infer<typeof guitarDirectorySchema>;
