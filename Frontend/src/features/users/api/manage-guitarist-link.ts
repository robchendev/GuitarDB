import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';

type LinkChange =
  | { action: 'visibility'; showUsername: boolean }
  | { action: 'request'; guitaristId: number; proof: string }
  | { action: 'assign' | 'remove'; userId: number; guitaristId: number }
  | { action: 'review'; id: number; approve: boolean; rowVersion: number };

export function useManageGuitaristLink() {
  return useMutation({
    mutationFn: async (change: LinkChange) => {
      const token = getSession().user?.token;
      const path =
        change.action === 'visibility'
          ? 'visibility'
          : change.action === 'request'
            ? 'requests'
            : change.action === 'review'
              ? `requests/${change.id}`
              : `users/${change.userId}${change.action === 'remove' ? `/${change.guitaristId}` : ''}`;
      const result = await request(`guitarist-links/${path}`, z.number(), {
        method:
          change.action === 'remove'
            ? 'DELETE'
            : change.action === 'request'
              ? 'POST'
              : change.action === 'review'
                ? 'PATCH'
                : 'PUT',
        ...(change.action === 'remove' ? {} : { body: JSON.stringify(change) }),
      });
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['guitarist-link'] }),
        queryClient.invalidateQueries({ queryKey: ['guitarist-link-users'] }),
        queryClient.invalidateQueries({
          queryKey: ['guitarist-link-requests'],
        }),
        queryClient.invalidateQueries({ queryKey: ['guitarists'] }),
        queryClient.invalidateQueries({ queryKey: ['moderation-audit'] }),
      ]),
  });
}
