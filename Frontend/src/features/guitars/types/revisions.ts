import { z } from 'zod';

import { revisionSnapshotMetadataSchema } from '@/types/revisions';

import { catalogExcerptSchema } from '@/types/catalog';
import { stringSetExcerptSchema } from '@/types/string-set';
import { tunerMachineHeadExcerptSchema } from '@/types/tuner-machine-head';

import {
  acousticGuitarSchema,
  classicalGuitarSchema,
  solidBodyGuitarSchema,
  hollowBodyGuitarSchema,
  pickupInstallationSchema,
} from './guitar';
import {
  bodyConstructionSchema,
  fingerboardRadiusTypeSchema,
  guitarTypeSchema,
  neckJointSchema,
} from './specifications';

const revisionMetadata = {
  ...revisionSnapshotMetadataSchema.shape,
  guitarId: z.number().int().nullable(),
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  createdById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
  updatedById: z.number().int().nullable(),
};
export const guitarRevisionSchema = z.discriminatedUnion('guitarType', [
  acousticGuitarSchema.extend(revisionMetadata),
  classicalGuitarSchema.extend(revisionMetadata),
  solidBodyGuitarSchema.extend(revisionMetadata),
  hollowBodyGuitarSchema.extend(revisionMetadata),
]);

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
    guitarType: change(guitarTypeSchema).optional(),
    guitarBodyShape: change(catalogExcerptSchema).optional(),
    guitarBracingType: change(catalogExcerptSchema).optional(),
    numberOfStrings: change(z.number().int()).optional(),
    numberOfFrets: change(z.number().int()).optional(),
    scaleLength: change(z.number()).optional(),
    isLeftHanded: change(z.boolean()).optional(),
    weightGrams: change(z.number().int()).optional(),
    pickups: change(z.array(pickupInstallationSchema)).optional(),
    stringSet: change(stringSetExcerptSchema).optional(),
    tunerMachineHead: change(tunerMachineHeadExcerptSchema).optional(),
    fingerboardMaterial: change(catalogExcerptSchema).optional(),
    fingerboardMaterialConstructionGrade:
      change(catalogExcerptSchema).optional(),
    neckMaterial: change(catalogExcerptSchema).optional(),
    neckMaterialConstructionGrade: change(catalogExcerptSchema).optional(),
    topMaterial: change(catalogExcerptSchema).optional(),
    topMaterialConstructionGrade: change(catalogExcerptSchema).optional(),
    backMaterial: change(catalogExcerptSchema).optional(),
    backMaterialConstructionGrade: change(catalogExcerptSchema).optional(),
    sidesMaterial: change(catalogExcerptSchema).optional(),
    sidesMaterialConstructionGrade: change(catalogExcerptSchema).optional(),
    bridgeMaterial: change(catalogExcerptSchema).optional(),
    bridgeMaterialConstructionGrade: change(catalogExcerptSchema).optional(),
    bindingMaterial: change(catalogExcerptSchema).optional(),
    saddleMaterial: change(catalogExcerptSchema).optional(),
    nutMaterial: change(catalogExcerptSchema).optional(),
    bridgePinMaterial: change(catalogExcerptSchema).optional(),
    bodyMaterial: change(catalogExcerptSchema).optional(),
    bodyConstruction: change(bodyConstructionSchema).optional(),
    nutWidthMm: change(z.number()).optional(),
    neckJoint: change(neckJointSchema).optional(),
    fingerboardRadiusType: change(fingerboardRadiusTypeSchema).optional(),
    fingerboardRadiusMm: change(z.number()).optional(),
    fingerboardEndRadiusMm: change(z.number()).optional(),
    lockingTuners: change(z.boolean()).optional(),
    tunerGearRatio: change(z.number()).optional(),
    hasVibrato: change(z.boolean()).optional(),
    bridgeStringLocking: change(z.boolean()).optional(),
    nutStringLocking: change(z.boolean()).optional(),
    supportsCoilSplitting: change(z.boolean()).optional(),
    supportsCoilTapping: change(z.boolean()).optional(),
    hasOnboardPreamp: change(z.boolean()).optional(),
  }),
});

export type GuitarDiff = z.infer<typeof guitarDiffSchema>;
