import { z } from 'zod';

const ratingSchema = z.number().int().min(-5).max(5).nullable();

export const soundProfileValuesSchema = z.object({
  tone: ratingSchema,
  sustain: ratingSchema,
  attack: ratingSchema,
  noteSeparation: ratingSchema,
  overtones: ratingSchema,
  fullness: ratingSchema,
  dynamicRange: ratingSchema,
  acousticVolume: ratingSchema,
});

export type SoundProfileValues = z.infer<typeof soundProfileValuesSchema>;
export type SoundProfileTrait = keyof SoundProfileValues;

export const emptySoundProfile: SoundProfileValues = {
  tone: null,
  sustain: null,
  attack: null,
  noteSeparation: null,
  overtones: null,
  fullness: null,
  dynamicRange: null,
  acousticVolume: null,
};

export const soundProfileInputSchema = soundProfileValuesSchema.refine(
  (values) => Object.values(values).some((value) => value !== null),
  { message: 'Answer at least one trait, or delete your sound profile.' },
);

export const soundProfileSchema = soundProfileValuesSchema.extend({
  userId: z.number().int().positive(),
  username: z.string().nullable(),
  updatedAt: z.string(),
});

export type SoundProfileVote = z.infer<typeof soundProfileSchema>;

const aggregateSchema = z.object({
  count: z.number().int().nonnegative(),
  average: z.number().min(-5).max(5).nullable(),
  median: z.number().min(-5).max(5).nullable(),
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
