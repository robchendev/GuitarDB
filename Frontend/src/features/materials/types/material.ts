import { z } from 'zod';

import { revisionMetadataSchema } from '@/types/revisions';

export const materialSchema = z.object({
  id: z.number().int().positive(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
  name: z.string(),
  description: z.string().nullable(),
});

export const materialRevisionSchema = materialSchema.extend({
  ...revisionMetadataSchema.shape,
  materialId: z.number().int().positive().nullable(),
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  createdById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
  updatedById: z.number().int().nullable(),
});

const change = <T>(schema: z.ZodType<T>) =>
  z.object({ old: schema.nullable(), new: schema.nullable() });

export const materialDiffSchema = z.object({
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
  }),
});

export type Material = z.infer<typeof materialSchema>;
export type MaterialRevision = z.infer<typeof materialRevisionSchema>;
export type MaterialDiff = z.infer<typeof materialDiffSchema>;
