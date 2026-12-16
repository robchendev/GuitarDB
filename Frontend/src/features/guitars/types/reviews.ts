import { z } from 'zod';

import { soundProfileValuesSchema } from '@/lib/sound-profile/values';

export const reviewMaxLength = 10_000;
export const reviewValuesSchema = z.object({
  review: z
    .string()
    .max(
      reviewMaxLength,
      'Reviews must be at most 10,000 characters, including spaces.',
    )
    .refine((value) => value.trim().length > 0, 'Write a review.'),
});
export type ReviewValues = z.infer<typeof reviewValuesSchema>;

const reviewIdentitySchema = z.object({
  userId: z.number().int().positive(),
  username: z.string().nullable(),
  updatedAt: z.string(),
});
export const reviewExcerptSchema = reviewIdentitySchema.extend({
  excerpt: z.string(),
  hasMore: z.boolean(),
  isHidden: z.boolean().optional(),
});
export const reviewSchema = reviewIdentitySchema.extend({
  id: z.number().int().positive(),
  review: z.string(),
  soundProfile: soundProfileValuesSchema.nullable(),
  isHidden: z.boolean().optional(),
  rowVersion: z.number().int().nonnegative().optional(),
});
export type GuitarReview = z.infer<typeof reviewSchema>;
export const myReviewSchema = z.object({
  review: z.string().nullable(),
  isHidden: z.boolean(),
});
