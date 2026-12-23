import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';

import { settingsSchema, userControlsSchema } from './get-controls';

type Settings = z.infer<typeof settingsSchema>;
type UserControls = z.infer<typeof userControlsSchema>;

export function useUpdateSettings() {
  return useMutation({
    mutationFn: (input: Settings) =>
      request('moderation/settings', z.number(), {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['moderation-settings'] }),
        queryClient.invalidateQueries({
          queryKey: ['contribution-permissions'],
        }),
        queryClient.invalidateQueries({ queryKey: ['moderation-audit'] }),
      ]),
  });
}

export function useUpdateUserControls(id: number) {
  return useMutation({
    mutationFn: (
      input: Pick<
        UserControls,
        | 'canEdit'
        | 'canVote'
        | 'canReview'
        | 'canPostInForum'
        | 'countVotes'
        | 'concurrencyStamp'
      >,
    ) =>
      request(`moderation/users/${id}`, z.number(), {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['moderation-users'] }),
        queryClient.invalidateQueries({
          queryKey: ['contribution-permissions'],
        }),
        queryClient.invalidateQueries({ queryKey: ['moderation-audit'] }),
        queryClient.invalidateQueries({ queryKey: ['sound-profiles'] }),
      ]),
  });
}
