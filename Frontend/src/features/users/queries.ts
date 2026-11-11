import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from '../../lib/api';
import { requestPage } from '../../lib/pagination';
import type { PageParams } from '../../lib/pagination';
import { revisionMetadataSchema } from '../revisions/models';

export const memberSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().nullable(),
});
export type Member = z.infer<typeof memberSchema>;
export const userRevisionSchema = revisionMetadataSchema.extend({
  rowVersion: z.number().int().nonnegative(),
  entityType: z.string(),
  entityName: z.string(),
  entityId: z.number().int().nullable(),
  updatedBy: z.string().nullable(),
});
export type UserRevision = z.infer<typeof userRevisionSchema>;
export function userOptions(username: string | undefined) {
  return queryOptions({
    queryKey: ['users', 'profile', username] as const,
    enabled: Boolean(username && username.length <= 20),
    queryFn: async ({ signal }) =>
      (
        await request(
          `users/${encodeURIComponent(username ?? '')}`,
          memberSchema,
          { signal },
        )
      ).data,
  });
}
export function usersOptions(params: PageParams, username: string) {
  return queryOptions({
    queryKey: ['users', 'list', params, username] as const,
    enabled: username.length <= 20,
    queryFn: ({ signal }) =>
      requestPage(
        `users/?page=${params.page}&pageSize=${params.pageSize}&username=${encodeURIComponent(username)}`,
        memberSchema,
        params,
        signal,
      ),
  });
}
export const statuses = [
  { value: '1', label: 'Draft' },
  { value: '2', label: 'Pending' },
  { value: '3', label: 'Rejected' },
  { value: '4', label: 'Committed' },
] as const;
export const statusFilterSchema = z.array(z.enum(['1', '2', '3', '4']));
export function userRevisionsOptions(
  userId: number,
  params: PageParams,
  status: string,
  contributions: boolean,
) {
  return queryOptions({
    staleTime: 0,
    queryKey: [
      'revisions',
      contributions ? 'contributions' : 'user',
      userId,
      params,
      status,
    ] as const,
    queryFn: ({ signal }) =>
      requestPage(
        `${contributions ? `revisions/committed/${userId}` : `users/${userId}/revisions`}?page=${params.page}&pageSize=${params.pageSize}${status ? `&status=${encodeURIComponent(status)}` : ''}`,
        userRevisionSchema,
        params,
        signal,
      ),
  });
}
