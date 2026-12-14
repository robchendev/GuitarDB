import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import {
  notificationKeys,
  notificationSettingsSchema,
} from './get-notifications';

async function update(userId: number, endpoint: string, value?: object) {
  const user = getSession().user;
  if (!user || user.id !== userId)
    throw new Error('Sign in with the same account before continuing.');
  await request(endpoint, z.undefined(), {
    method: 'PUT',
    ...(value && { body: JSON.stringify(value) }),
  });
  assertCurrentSession(user.token);
}

export function useReadNotification(userId: number) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (id: number | 'all') =>
      update(
        userId,
        id === 'all' ? 'notifications/read' : `notifications/${id}/read`,
      ),
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: notificationKeys.items(userId) }),
        cache.invalidateQueries({ queryKey: notificationKeys.unread(userId) }),
      ]);
    },
  });
}

export function useSaveNotificationSettings(userId: number) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: async (
      settings: z.infer<typeof notificationSettingsSchema>,
    ) => {
      await update(userId, 'notifications/settings', settings);
      return settings;
    },
    onSuccess: (settings) =>
      cache.setQueryData(notificationKeys.settings(userId), settings),
  });
}
