import { z } from 'zod';

const revisionStatusSchema = z.enum([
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

export type GuitarRevisionReference = { guitarId: number | null; id: number };
