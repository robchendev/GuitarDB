import { z } from 'zod';

import {
  soundProfileInputSchema,
  soundProfileValuesSchema,
} from '@/lib/sound-profile/values';

const countSchema = z.number().int().nonnegative();
const idSchema = z.number().int().positive();

export const userProfileSchema = z.object({
  id: idSchema,
  createdAt: z.iso.datetime({ offset: true }),
  publishedEdits: countSchema,
  soundProfileVotes: countSchema,
  forumPosts: countSchema,
  reviews: countSchema,
  soundProfilePreference: soundProfileValuesSchema.nullable(),
});

const guitarActivitySchema = z.object({
  guitarId: idSchema,
  guitarName: z.string(),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const userVoteSchema = guitarActivitySchema.extend({
  traits: soundProfileValuesSchema,
});

export const userReviewSchema = guitarActivitySchema.extend({
  excerpt: z.string(),
  hasMore: z.boolean(),
});

export const userForumPostSchema = z.object({
  id: idSchema,
  threadId: idSchema,
  threadTitle: z.string(),
  number: idSchema,
  createdAt: z.iso.datetime({ offset: true }),
});

export const preferenceSchema = z.object({
  traits: soundProfileInputSchema,
  isPrivate: z.boolean(),
});

export const preferenceResponseSchema = z.object({
  preference: preferenceSchema.nullable(),
});

export type SoundProfilePreference = z.infer<typeof preferenceSchema>;
