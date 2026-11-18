import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';

const statisticsSchema = z.object({
  createdAt: z.string().datetime(),
  submitted: z.number().int().nonnegative(),
  approved: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
  rejected: z.number().int().nonnegative(),
});

export function getSubmitterStatisticsQueryOptions(userId: number | null) {
  return queryOptions({
    queryKey: ['users', 'revision-statistics', userId] as const,
    enabled: userId !== null,
    staleTime: 0,
    queryFn: async ({ signal }) =>
      (
        await request(`users/${userId}/revision-statistics`, statisticsSchema, {
          signal,
        })
      ).data,
  });
}
