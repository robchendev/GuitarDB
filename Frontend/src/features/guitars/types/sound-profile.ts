import { z } from 'zod';

import {
  soundProfileValuesSchema,
  type SoundProfileTrait,
  type SoundProfileValues,
} from '@/lib/sound-profile/values';

export const soundProfileSchema = soundProfileValuesSchema.extend({
  review: z.string().nullable(),
  userId: z.number().int().positive(),
  username: z.string().nullable(),
  updatedAt: z.string(),
  isHidden: z.boolean().optional(),
  rowVersion: z.number().int().nonnegative().optional(),
});

export type SoundProfileVote = z.infer<typeof soundProfileSchema>;

export const mySoundProfileSchema = z.object({
  profile: soundProfileSchema.nullable(),
  hasStoredVote: z.boolean(),
});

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
export type SoundProfileDrafts = Map<
  string,
  { values: SoundProfileValues; editedTraits: SoundProfileTrait[] }
>;
