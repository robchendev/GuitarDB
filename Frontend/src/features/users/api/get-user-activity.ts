import { queryOptions } from '@tanstack/react-query';
import type { z } from 'zod';

import { discussionPostPath } from '@/config/paths';
import { requestPage } from '@/lib/pagination';
import type { SoundProfileValues } from '@/lib/sound-profile/values';
import type { PageParams } from '@/types/pagination';

import {
  userForumPostSchema,
  userReviewSchema,
  userVoteSchema,
} from '../types/profile';

export type UserActivityKind =
  | 'sound-profile-votes'
  | 'forum-posts'
  | 'reviews';

type ActivityRow = {
  id: number;
  label: string;
  href: string;
  date: string;
  excerpt?: string;
  traits?: SoundProfileValues;
};

export function getUserActivityQueryOptions(
  username: string,
  userId: number,
  kind: UserActivityKind,
  params: PageParams,
) {
  return queryOptions({
    queryKey: ['users', kind, username.toUpperCase(), userId, params] as const,
    staleTime: 0,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const path = `users/${encodeURIComponent(username)}/${kind}?page=${params.page}&pageSize=${params.pageSize}`;
      async function mapPage<T>(
        schema: z.ZodType<T>,
        toRow: (item: T) => ActivityRow,
      ) {
        const page = await requestPage(path, schema, params, signal, {
          anonymous: true,
        });
        return { ...page, items: page.items.map(toRow) };
      }

      switch (kind) {
        case 'forum-posts':
          return mapPage(userForumPostSchema, (post) => ({
            id: post.id,
            label: `${post.threadTitle} · Post #${post.number}`,
            href: discussionPostPath(
              `/forums/threads/${post.threadId}`,
              post.id,
            ),
            date: post.createdAt,
          }));
        case 'reviews':
          return mapPage(userReviewSchema, (review) => ({
            id: review.guitarId,
            label: review.guitarName,
            href: `/guitars/${review.guitarId}/reviews/${userId}`,
            date: review.updatedAt,
            excerpt: review.excerpt + (review.hasMore ? '...' : ''),
          }));
        case 'sound-profile-votes':
          return mapPage(userVoteSchema, (vote) => ({
            id: vote.guitarId,
            label: vote.guitarName,
            href: `/guitars/${vote.guitarId}/sound-profiles`,
            date: vote.updatedAt,
            traits: vote.traits,
          }));
      }
    },
  });
}
