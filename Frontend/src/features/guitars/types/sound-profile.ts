import { z } from 'zod';

const ratingSchema = z.number().int().min(0).max(10).nullable();
export const soundProfileReviewMaxLength = 10_000;

export const soundProfileValuesSchema = z.object({
  tone: ratingSchema,
  sustain: ratingSchema,
  attack: ratingSchema,
  noteSeparation: ratingSchema,
  overtones: ratingSchema,
  fullness: ratingSchema,
  dynamicRange: ratingSchema,
  acousticVolume: ratingSchema,
  review: z
    .string()
    .max(
      soundProfileReviewMaxLength,
      'Reviews must be at most 10,000 characters, including spaces.',
    )
    .nullable(),
});

export type SoundProfileValues = z.infer<typeof soundProfileValuesSchema>;
export type SoundProfileTrait = Exclude<keyof SoundProfileValues, 'review'>;

export const emptySoundProfile: SoundProfileValues = {
  tone: null,
  sustain: null,
  attack: null,
  noteSeparation: null,
  overtones: null,
  fullness: null,
  dynamicRange: null,
  acousticVolume: null,
  review: null,
};

export const soundProfileInputSchema = soundProfileValuesSchema.refine(
  ({ review, ...ratings }) =>
    Object.values(ratings).some((value) => value !== null) ||
    Boolean(review?.trim()),
  { message: 'Rate at least one trait or write a review.' },
);

export const soundProfileSchema = soundProfileValuesSchema.extend({
  userId: z.number().int().positive(),
  username: z.string().nullable(),
  updatedAt: z.string(),
  isHidden: z.boolean().optional(),
  rowVersion: z.number().int().nonnegative().optional(),
});

export type SoundProfileVote = z.infer<typeof soundProfileSchema>;

const aggregateSchema = z.object({
  count: z.number().int().nonnegative(),
  average: z.number().min(0).max(10).nullable(),
  median: z.number().min(0).max(10).nullable(),
});

export const soundProfileSummarySchema = z.object({
  tone: aggregateSchema,
  sustain: aggregateSchema,
  attack: aggregateSchema,
  noteSeparation: aggregateSchema,
  overtones: aggregateSchema,
  fullness: aggregateSchema,
  dynamicRange: aggregateSchema,
  acousticVolume: aggregateSchema,
});

export type SoundProfileSummary = z.infer<typeof soundProfileSummarySchema>;
export type SoundProfileDrafts = Map<string, SoundProfileValues>;
