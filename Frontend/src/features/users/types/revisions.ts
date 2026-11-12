import { z } from 'zod';

import { revisionMetadataSchema } from '@/types/revisions';

export const userRevisionSchema = revisionMetadataSchema.extend({
  rowVersion: z.number().int().nonnegative(),
  entityType: z.string(),
  entityName: z.string(),
  entityId: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
});

export type UserRevision = z.infer<typeof userRevisionSchema>;

export const statuses = [
  { value: '1', label: 'Draft' },
  { value: '2', label: 'Pending' },
  { value: '3', label: 'Rejected' },
  { value: '4', label: 'Committed' },
] as const;

export const statusFilterSchema = z.array(z.enum(['1', '2', '3', '4']));
