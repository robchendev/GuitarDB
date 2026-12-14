import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { requestPage } from '@/lib/pagination';
import { revisionMetadataWithEntityIdentifierSchema } from '@/types/revisions';

export const recentChangeSchema =
  revisionMetadataWithEntityIdentifierSchema.extend({
    reviewedAt: z.string().nullable().optional(),
    reviewedById: z.number().int().nullable().optional(),
  });

export function getRecentChangesQueryOptions(
  page: number,
  userId: number | null,
  unreviewed: boolean,
) {
  return queryOptions({
    queryKey: ['recent-changes', userId, page, unreviewed],
    queryFn: ({ signal }) =>
      requestPage(
        `revisions/recent?page=${page}&pageSize=20${unreviewed ? '&reviewed=false' : ''}`,
        recentChangeSchema,
        { page, pageSize: 20 },
        signal,
      ),
  });
}
