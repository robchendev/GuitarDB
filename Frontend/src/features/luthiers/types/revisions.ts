import { z } from 'zod';

import { revisionSnapshotMetadataSchema } from '@/types/revisions';

import { luthierSchema } from './luthier';

export const luthierRevisionSchema = luthierSchema.extend({
  ...revisionSnapshotMetadataSchema.shape,
  luthierId: z.number().int().positive().nullable(),
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  createdById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
  updatedById: z.number().int().nullable(),
});

export type LuthierRevision = z.infer<typeof luthierRevisionSchema>;

const change = <T>(schema: z.ZodType<T>) =>
  z.object({ old: schema.nullable(), new: schema.nullable() });

export const luthierDiffSchema = z.object({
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
    country: change(z.object({ id: z.string(), name: z.string() })).optional(),
    websites: change(z.string().array()).optional(),
  }),
});

export type LuthierDiff = z.infer<typeof luthierDiffSchema>;
