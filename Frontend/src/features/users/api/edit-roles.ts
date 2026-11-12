import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';

import { rolesSchema } from '../types/roles';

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
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}
