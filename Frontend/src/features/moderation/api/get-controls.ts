import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { requestPage } from '@/lib/pagination';

export const settingsSchema = z.object({
  editingPaused: z.boolean(),
  reviewsPaused: z.boolean(),
  rowVersion: z.number().int().nonnegative(),
});
export const userControlsSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().nullable(),
  canEdit: z.boolean(),
  canVote: z.boolean(),
  canReview: z.boolean(),
  canPostInForum: z.boolean(),
  countVotes: z.boolean(),
  isStaff: z.boolean(),
  concurrencyStamp: z.string(),
});
const auditSchema = z.object({
  id: z.number().int().positive(),
  actor: z.string().nullable(),
  createdAt: z.string(),
  action: z.string(),
  targetType: z.string(),
  targetId: z.number().int(),
  before: z.string(),
  after: z.string(),
});

export function getSettingsQueryOptions() {
  return queryOptions({
    queryKey: ['moderation-settings'],
    queryFn: async ({ signal }) =>
      (await request('moderation/settings', settingsSchema, { signal })).data,
  });
}
export function getControlUsersQueryOptions(username: string, page: number) {
  return queryOptions({
    queryKey: ['moderation-users', username, page],
    queryFn: ({ signal }) =>
      requestPage(
        `moderation/users?username=${encodeURIComponent(username)}&page=${page}&pageSize=20`,
        userControlsSchema,
        { page, pageSize: 20 },
        signal,
      ),
  });
}
export function getAuditQueryOptions(page: number) {
  return queryOptions({
    queryKey: ['moderation-audit', page],
    queryFn: ({ signal }) =>
      requestPage(
        `moderation/audit?page=${page}&pageSize=20`,
        auditSchema,
        { page, pageSize: 20 },
        signal,
      ),
  });
}
