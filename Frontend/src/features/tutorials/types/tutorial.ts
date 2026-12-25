import { gunzipSync } from 'fflate';
import { z } from 'zod';
import { tutorialGlossary } from '@/components/markdown/glossary-markdown';

import type { EntityFormProps } from '@/types/entities';
import { revisionSnapshotMetadataSchema } from '@/types/revisions';
import {
  maxTutorialBodyLength,
  tutorialNotation,
  inspectTutorialNotation,
  invalidNotationMessage,
} from '@/components/markdown/notation-markdown';

export const tutorialTagSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  parentId: z.number().int().positive().nullable(),
  isGroupOnly: z.boolean(),
});
export type TutorialTag = z.infer<typeof tutorialTagSchema>;

export const tutorialLinkSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});
export type TutorialLink = z.infer<typeof tutorialLinkSchema>;

const bodySchema = z.base64().transform((value, context) => {
  try {
    return new TextDecoder('utf-8', {
      fatal: true,
      ignoreBOM: true,
    }).decode(
      gunzipSync(Uint8Array.from(atob(value), (char) => char.charCodeAt(0))),
    );
  } catch {
    context.addIssue({
      code: 'custom',
      message: 'Invalid compressed tutorial body.',
    });
    return z.NEVER;
  }
});

const contentSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  body: bodySchema,
  tags: tutorialTagSchema.array(),
  prerequisites: tutorialLinkSchema.array(),
  description: z.null().default(null),
});

export const tutorialSchema = contentSchema.extend({
  continueLearning: tutorialLinkSchema.array(),
  baseRevisionId: z.number().int().positive().nullable().optional(),
  createdAt: z.string().nullable(),
  createdById: z.number().int().nullable(),
  createdBy: z.string().nullable(),
  likeCount: z.number().int().nonnegative(),
  isLiked: z.boolean(),
});
export type Tutorial = z.infer<typeof tutorialSchema>;

export const tutorialRevisionSchema = contentSchema.extend({
  ...revisionSnapshotMetadataSchema.shape,
  tutorialId: z.number().int().positive().nullable(),
  rowVersion: z.number().int().nonnegative(),
  createdById: z.number().int().nullable(),
  updatedById: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
});
export type TutorialRevision = z.infer<typeof tutorialRevisionSchema>;

const change = <T>(schema: z.ZodType<T>) =>
  z.object({ old: schema.nullable(), new: schema.nullable() });
export const tutorialDiffSchema = z.object({
  rowVersion: z.number().int().nonnegative(),
  changes: z
    .object({
      id: change(z.number().int()),
      body: change(bodySchema).optional(),
    })
    .catchall(z.unknown()),
});
export type TutorialDiff = z.infer<typeof tutorialDiffSchema>;

export const tutorialInputSchema = z.object({
  name: z.string().trim().min(1, 'Enter a tutorial title.').max(200),
  body: z
    .string()
    .min(1, 'Enter the tutorial body.')
    .max(maxTutorialBodyLength)
    .superRefine(async (value, context) => {
      const glossaryError = tutorialGlossary(value).error;
      if (glossaryError)
        context.addIssue({ code: 'custom', message: glossaryError });
      const notation = tutorialNotation(value);
      const error =
        value.length <= maxTutorialBodyLength
          ? (await inspectTutorialNotation(notation)).error
          : null;
      if (error)
        context.addIssue({
          code: 'custom',
          message: error === 'Invalid tab' ? invalidNotationMessage : error,
        });
      if (notation.proseLength > 100_000)
        context.addIssue({
          code: 'custom',
          message: 'Body exceeds 100000 prose characters.',
        });
    })
    .refine((value) => value.trim().length > 0, 'Enter the tutorial body.'),
  comment: z.string().trim().min(1, 'Enter an edit summary.').max(300),
  tagIds: z.number().int().positive().array(),
  prerequisites: tutorialLinkSchema
    .array()
    .refine(
      (items) => new Set(items.map(({ id }) => id)).size === items.length,
      'Prerequisite IDs must be positive and unique.',
    ),
});
export type TutorialInput = z.infer<typeof tutorialInputSchema>;
export type TutorialFormProps = EntityFormProps<Tutorial, TutorialRevision>;

export function tutorialRevisionInput(input: TutorialInput) {
  const { prerequisites, ...content } = input;
  return { ...content, prerequisiteIds: prerequisites.map(({ id }) => id) };
}
