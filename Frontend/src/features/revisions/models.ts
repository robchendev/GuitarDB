import { z } from 'zod';
import { guitarSchema } from '../catalog/models';

export const revisionStatusSchema = z.enum([
  'Draft',
  'Pending',
  'Rejected',
  'Committed',
]);
export const revisionMetadataSchema = z.object({
  id: z.number().int().positive(),
  comment: z.string(),
  status: revisionStatusSchema,
  createdBy: z.string().nullable(),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
  version: z.number().int().nullable(),
  parentRevisionId: z.number().int().nullable(),
});
export const guitarRevisionSchema = guitarSchema.extend({
  guitarId: z.number().int().nullable(),
  comment: z.string(),
  status: revisionStatusSchema,
  version: z.number().int().nullable(),
  parentRevisionId: z.number().int().nullable(),
  rowVersion: z.number().int().min(0).max(4_294_967_295),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
  createdBy: z.string().nullable(),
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
    luthier: change(
      z.object({ id: z.number().int(), name: z.string() }),
    ).optional(),
    country: change(z.object({ id: z.string(), name: z.string() })).optional(),
  }),
});
export function revisionPath(
  snapshot: Pick<GuitarRevision, 'guitarId' | 'id'>,
) {
  return `/guitars/${snapshot.guitarId ?? 'new'}/revisions/${snapshot.id}`;
}
