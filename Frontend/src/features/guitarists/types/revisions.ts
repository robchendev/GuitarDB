import { z } from 'zod';

import {
  revisionDependencySchema,
  revisionMetadataSchema,
} from '@/types/revisions';

import {
  guitaristSchema,
  genderSchema,
  guitarLinkSchema,
  relationshipSchema,
  platformLinkSchema,
} from './guitarist';

export const guitaristRevisionSchema = guitaristSchema.extend({
  ...revisionMetadataSchema.shape,
  guitaristId: z.number().int().positive().nullable(),
  canApproveOwnRevision: z.boolean(),
  dependencies: revisionDependencySchema.array().default([]),
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  createdById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
  updatedById: z.number().int().nullable(),
});

export type GuitaristRevision = z.infer<typeof guitaristRevisionSchema>;

const change = <T>(schema: z.ZodType<T>) =>
  z.object({ old: schema.nullable(), new: schema.nullable() });

export const guitaristDiffSchema = z.object({
  entityId: z.number().int(),
  rowVersion: z.number().int().nonnegative(),
  changes: z.object({
    id: change(z.number().int()),
    version: change(z.number().int()),
    createdAt: change(z.string()),
    createdBy: change(z.string()),
    comment: change(z.string()),
    dependencies: change(revisionDependencySchema.array()).optional(),
    name: change(z.string()).optional(),
    description: change(z.string()).optional(),
    country: change(z.object({ id: z.string(), name: z.string() })).optional(),
    gender: change(genderSchema).optional(),
    websites: change(z.string().array()).optional(),
    platforms: change(platformLinkSchema.array()).optional(),
    guitars: change(guitarLinkSchema.array()).optional(),
    brands: change(relationshipSchema.array()).optional(),
    luthiers: change(relationshipSchema.array()).optional(),
  }),
});

export type GuitaristDiff = z.infer<typeof guitaristDiffSchema>;
