import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';

const refreshInterval = 60_000;

const itemSchema = z.object({
  id: z.number().int().positive(),
  mentioned: z.boolean(),
  replied: z.boolean(),
  createdAt: z.string(),
  readAt: z.string().nullable(),
  followed: z.boolean(),
  reviewCommented: z.boolean(),
  postId: z.number().int().positive(),
  threadId: z.number().int().positive().nullable(),
  threadTitle: z.string().nullable(),
  guitarId: z.number().int().positive().nullable(),
  reviewAuthorId: z.number().int().positive().nullable(),
});

const inboxSchema = z.object({
  items: itemSchema.array(),
  nextCursor: z.number().int().positive().nullable(),
});

export const notificationSettingsSchema = z.object({
  mentions: z.boolean(),
  replies: z.boolean(),
  reviewComments: z.boolean(),
});

export const notificationKeys = {
  items: (userId: number) =>
    ['discussion-notifications', userId, 'inbox'] as const,
  unread: (userId: number | null) =>
    ['discussion-notifications', userId, 'unread'] as const,
  settings: (userId: number) =>
    ['discussion-notifications', userId, 'settings'] as const,
};

export function inboxQuery(userId: number, unreadOnly: boolean) {
  return infiniteQueryOptions({
    queryKey: [...notificationKeys.items(userId), unreadOnly],
    initialPageParam: null as number | null,
    queryFn: async ({ pageParam, signal }) => {
      const search = new URLSearchParams({ unreadOnly: String(unreadOnly) });
      if (pageParam !== null) search.set('before', String(pageParam));
      return (await request(`notifications?${search}`, inboxSchema, { signal }))
        .data;
    },
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: refreshInterval,
  });
}

export function unreadNotificationsQuery(userId: number | null) {
  return queryOptions({
    queryKey: notificationKeys.unread(userId),
    queryFn: async ({ signal }) =>
      (await request('notifications/unread', z.boolean(), { signal })).data,
    enabled: userId !== null,
    staleTime: 30_000,
    refetchInterval: refreshInterval,
  });
}

export function notificationSettingsQuery(userId: number) {
  return queryOptions({
    queryKey: notificationKeys.settings(userId),
    queryFn: async ({ signal }) =>
      (
        await request('notifications/settings', notificationSettingsSchema, {
          signal,
        })
      ).data,
  });
}
