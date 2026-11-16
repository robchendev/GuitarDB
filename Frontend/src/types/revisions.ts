import { z } from 'zod';

export const revisionContentSchema = z.object({
  name: z
    .string()
    .min(1, 'Please enter a name')
    .max(100, 'Name must be at most 100 characters')
    .refine((value) => value.trim().length > 0, 'Please enter a name'),
  description: z
    .string()
    .max(2000, 'Description must be at most 2000 characters'),
  comment: z
    .string()
    .min(1, 'Please enter a comment')
    .max(300, 'Comment must be at most 300 characters')
    .refine((value) => value.trim().length > 0, 'Please enter a comment'),
});

export type RevisionContentValues = z.infer<typeof revisionContentSchema>;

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

export type RevisionMetadata = z.infer<typeof revisionMetadataSchema>;

export type GuitarRevisionReference = { guitarId: number | null; id: number };
export type BrandRevisionReference = { brandId: number | null; id: number };
export type LuthierRevisionReference = { luthierId: number | null; id: number };
