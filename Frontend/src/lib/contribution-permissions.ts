import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { useAuth } from '@/lib/auth';

import { request } from './api-client';

export const permissionsSchema = z.object({
  canEdit: z.boolean(),
  canVote: z.boolean(),
  canReview: z.boolean(),
  editingPaused: z.boolean(),
  reviewsPaused: z.boolean(),
  isModerator: z.boolean(),
});

export const entityLockSchema = z.object({
  isLocked: z.boolean(),
  rowVersion: z.number().int().nonnegative(),
});

export function useContributionPermissions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['contribution-permissions', user?.id],
    enabled: Boolean(user),
    staleTime: 15_000,
    queryFn: async ({ signal }) =>
      (await request('moderation/permissions', permissionsSchema, { signal }))
        .data,
  });
}

export function entityLockPath(type: string, id: number | null) {
  const resource =
    type === 'Construction / Grade' ? 'MaterialConstructionGrade' : type;
  return `moderation/entities/${resource}/${id}`;
}

export function entityLockQueryOptions(type: string, id: number | null) {
  return queryOptions({
    queryKey: ['entity-lock', type, id],
    enabled: id !== null,
    staleTime: 15_000,
    queryFn: async ({ signal }) =>
      (
        await request(entityLockPath(type, id), entityLockSchema, {
          signal,
          anonymous: true,
        })
      ).data,
  });
}
