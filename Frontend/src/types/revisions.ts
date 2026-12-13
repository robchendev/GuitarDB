import { z } from 'zod';

import type { revisionFieldLabels } from '@/constants/revision-field-labels';

export type RevisionFieldLabels = typeof revisionFieldLabels;

function requiredText(label: string, maximum: number, article = 'a') {
  const required = `Please enter ${article} ${label.toLowerCase()}`;
  return z
    .string()
    .min(1, required)
    .max(maximum, `${label} must be at most ${maximum} characters`)
    .refine((value) => value.trim().length > 0, required);
}

export function createRevisionContentSchema(labels: RevisionFieldLabels) {
  return z.object({
    name: requiredText(labels.name, 100),
    description: z
      .string()
      .max(2000, `${labels.description} must be at most 2000 characters`),
    comment: requiredText(labels.comment, 300, 'an'),
  });
}

export type RevisionContentValues = z.infer<
  ReturnType<typeof createRevisionContentSchema>
>;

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

export const revisionDependencySchema = z.object({
  field: z.string(),
  entityType: z.enum(['Guitar', 'Brand', 'Luthier']),
  revisionId: z.number().int().positive(),
  entityId: z.number().int().positive().nullable(),
  name: z.string(),
  status: revisionStatusSchema,
  isPrimary: z.boolean(),
  startDate: z.iso.date().nullable().default(null),
  endDate: z.iso.date().nullable().default(null),
});
export type RevisionDependency = z.infer<typeof revisionDependencySchema>;

export type RevisionMetadata = z.infer<typeof revisionMetadataSchema>;

export const revisionMetadataWithEntityIdentifierSchema =
  revisionMetadataSchema.extend({
    rowVersion: z.number().int().nonnegative(),
    entityType: z.string(),
    entityName: z.string(),
    entityId: z.number().int().nullable(),
    updatedBy: z.string().nullable(),
  });

export type RevisionMetadataWithEntityIdentifier = z.infer<
  typeof revisionMetadataWithEntityIdentifierSchema
>;

export type GuitarRevisionReference = { guitarId: number | null; id: number };
export type BrandRevisionReference = { brandId: number | null; id: number };
export type LuthierRevisionReference = { luthierId: number | null; id: number };
export type GuitaristRevisionReference = {
  guitaristId: number | null;
  id: number;
};
