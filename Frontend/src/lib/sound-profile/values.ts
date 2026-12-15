import { z } from 'zod';

const ratingSchema = z.number().int().min(0).max(10).nullable();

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
  (ratings) => Object.values(ratings).some((value) => value !== null),
  { message: 'Rate at least one trait.' },
);
