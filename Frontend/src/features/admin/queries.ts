import { queryOptions, useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from '../../lib/api';
import { requestPage } from '../../lib/pagination';
import type { PageParams } from '../../lib/pagination';
import { queryClient } from '../../lib/query-client';
import { getSession } from '../auth/session';
import { memberSchema } from '../users/queries';

export const availableRoles = ['Admin', 'Moderator'] as const;
export const rolesSchema = z.array(z.enum(availableRoles));
export const adminUserSchema = memberSchema.extend({
  roles: z.array(z.string()),
});
export type AdminUser = z.infer<typeof adminUserSchema>;
export function adminUsersOptions(params: PageParams, username: string) {
  return queryOptions({
    queryKey: ['admin', 'users', params, username] as const,
    enabled: username.length <= 20,
    queryFn: ({ signal }) =>
      requestPage(
        `admin/users-with-roles?page=${params.page}&pageSize=${params.pageSize}&username=${encodeURIComponent(username)}`,
        adminUserSchema,
        params,
        signal,
      ),
  });
}
function sameSession(token: string | undefined) {
  if (!token || getSession().user?.token !== token)
    throw new Error('Your session changed. Reload before continuing.');
}
export function useEditRoles() {
  return useMutation({
    mutationFn: async ({
      username,
      roles,
    }: {
      username: string;
      roles: z.infer<typeof rolesSchema>;
    }) => {
      const token = getSession().user?.token;
      const result = await request(
        `admin/edit-roles/${encodeURIComponent(username)}?roles=${encodeURIComponent(roles.length ? roles.join(',') : 'Empty')}`,
        z.array(z.string()),
        { method: 'POST', body: '{}' },
      );
      sameSession(token);
      return result.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}
export function useDeleteGuitar() {
  return useMutation({
    mutationFn: async (id: number) => {
      const token = getSession().user?.token;
      await request(`guitars/${id}`, z.union([z.null(), z.undefined()]), {
        method: 'DELETE',
      });
      sameSession(token);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['guitars'] }),
        queryClient.invalidateQueries({ queryKey: ['revisions'] }),
      ]);
    },
  });
}
