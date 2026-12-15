import { z } from 'zod';

import { revisionMetadataSchema } from '@/types/revisions';

import { catalogExcerptSchema } from '@/types/catalog';
import { pickupExcerptSchema } from '@/types/pickup';
import { stringSetExcerptSchema } from '@/types/string-set';

import { guitarSchema } from './guitar';

export const guitarRevisionSchema = guitarSchema.extend({
  ...revisionMetadataSchema.shape,
  guitarId: z.number().int().nullable(),
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  createdById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
  updatedById: z.number().int().nullable(),
});

export type GuitarRevision = z.infer<typeof guitarRevisionSchema>;

const change = <T>(schema: z.ZodType<T>) =>
  z.object({ old: schema.nullable(), new: schema.nullable() });

export const guitarDiffSchema = z.object({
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
    brand: change(
      z.object({ id: z.number().int(), name: z.string() }),
    ).optional(),
    luthier: change(
      z.object({ id: z.number().int(), name: z.string() }),
    ).optional(),
    country: change(z.object({ id: z.string(), name: z.string() })).optional(),
    guitarType: change(catalogExcerptSchema).optional(),
    guitarBodyShape: change(catalogExcerptSchema).optional(),
    guitarBracingType: change(catalogExcerptSchema).optional(),
    numberOfStrings: change(z.number().int()).optional(),
    numberOfFrets: change(z.number().int()).optional(),
    scaleLength: change(z.number()).optional(),
    isLeftHanded: change(z.boolean()).optional(),
    weightGrams: change(z.number().int()).optional(),
    pickups: change(z.array(pickupExcerptSchema)).optional(),
    stringSet: change(stringSetExcerptSchema).optional(),
    fingerboardMaterial: change(catalogExcerptSchema).optional(),
    fingerboardMaterialConstruction: change(catalogExcerptSchema).optional(),
    fingerboardMaterialGrade: change(catalogExcerptSchema).optional(),
    neckMaterial: change(catalogExcerptSchema).optional(),
    neckMaterialConstruction: change(catalogExcerptSchema).optional(),
    neckMaterialGrade: change(catalogExcerptSchema).optional(),
    topMaterial: change(catalogExcerptSchema).optional(),
    topMaterialConstruction: change(catalogExcerptSchema).optional(),
    topMaterialGrade: change(catalogExcerptSchema).optional(),
    backMaterial: change(catalogExcerptSchema).optional(),
    backMaterialConstruction: change(catalogExcerptSchema).optional(),
    backMaterialGrade: change(catalogExcerptSchema).optional(),
    sidesMaterial: change(catalogExcerptSchema).optional(),
    sidesMaterialConstruction: change(catalogExcerptSchema).optional(),
    sidesMaterialGrade: change(catalogExcerptSchema).optional(),
    bridgeMaterial: change(catalogExcerptSchema).optional(),
    bridgeMaterialConstruction: change(catalogExcerptSchema).optional(),
    bridgeMaterialGrade: change(catalogExcerptSchema).optional(),
    bindingMaterial: change(catalogExcerptSchema).optional(),
    saddleMaterial: change(catalogExcerptSchema).optional(),
    nutMaterial: change(catalogExcerptSchema).optional(),
    bridgePinMaterial: change(catalogExcerptSchema).optional(),
  }),
});

export type GuitarDiff = z.infer<typeof guitarDiffSchema>;
