import { z } from 'zod';

import { revisionMetadataSchema } from '@/types/revisions';

import { catalogExcerptSchema, guitarSchema } from './guitar';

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
  }),
});

export type GuitarDiff = z.infer<typeof guitarDiffSchema>;
