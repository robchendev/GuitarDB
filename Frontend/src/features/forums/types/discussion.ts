import { z } from 'zod';

export const boardSchema = z.object({ id: z.string(), name: z.string() });
export type Board = z.infer<typeof boardSchema>;

const topicIdentitySchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
});

export const topicSchema = topicIdentitySchema.extend({
  boards: z.string().array(),
});

export const listedTopicSchema = topicIdentitySchema.extend({
  isHidden: z.boolean(),
  replyCount: z.number().int().nonnegative(),
  starter: z.string().nullable(),
  lastPostId: z.number().int().positive(),
  lastPoster: z.string().nullable(),
  lastPostAt: z.string(),
});

const postSchema = z.object({
  id: z.number().int().positive(),
  number: z.number().int().positive(),
  authorId: z.number().int().nullable(),
  authorName: z.string().nullable(),
  body: z.string().nullable(),
  createdAt: z.string(),
  editedAt: z.string().nullable(),
  isHidden: z.boolean(),
  replyToId: z.number().int().positive().nullable(),
  replyToNumber: z.number().int().positive().nullable(),
  mentions: z
    .object({
      start: z.number().int().nonnegative(),
      length: z.number().int().positive(),
      username: z.string(),
    })
    .array(),
});
export type DiscussionPost = z.infer<typeof postSchema>;

export const discussionPageSchema = z.object({
  posts: postSchema.array(),
  page: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
  totalCount: z.number().int().nonnegative(),
  canReply: z.boolean(),
  canModerate: z.boolean(),
  isFollowing: z.boolean(),
});

export const bodyLimit = 32_768;
export const titleLimit = 200;
export const postInputSchema = z.object({
  body: z.string().trim().min(1, 'Write a message.').max(bodyLimit),
});
export const topicInputSchema = postInputSchema.extend({
  title: z.string().trim().min(1, 'Enter a topic title.').max(titleLimit),
  boards: z.string().array().min(1, 'Choose at least one board.'),
});
export type PostInput = z.infer<typeof postInputSchema>;
export type TopicInput = z.infer<typeof topicInputSchema>;
