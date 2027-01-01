import { z } from 'zod';

export const homeChangeSchema = z.object({
  revisionId: z.number().int(),
  parentRevisionId: z.number().int().nullable(),
  entityType: z.string(),
  entityId: z.number().int().nullable(),
  entityName: z.string(),
  version: z.number().int().nullable(),
  authorUsername: z.string().nullable(),
  committedAt: z.string(),
});

export const homeReviewSchema = z.object({
  guitarId: z.number().int(),
  guitarName: z.string(),
  guitarMakerName: z.string().nullable(),
  userId: z.number().int(),
  username: z.string().nullable(),
  excerpt: z.string(),
  hasMore: z.boolean(),
  updatedAt: z.string(),
  isHidden: z.boolean().nullable(),
});

export const homeDiscussionSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  boards: z.array(z.string()),
  isHidden: z.boolean(),
  replyCount: z.number().int(),
  lastPostId: z.number().int(),
  lastAuthorUsername: z.string().nullable(),
  lastPostAt: z.string(),
});

export const homeSchema = z.object({
  recentChanges: z.array(homeChangeSchema),
  recentReviews: z.array(homeReviewSchema),
  recentDiscussions: z.array(homeDiscussionSchema),
});

export type HomeChange = z.infer<typeof homeChangeSchema>;
export type HomeReview = z.infer<typeof homeReviewSchema>;
export type HomeDiscussion = z.infer<typeof homeDiscussionSchema>;
export type HomeData = z.infer<typeof homeSchema>;
