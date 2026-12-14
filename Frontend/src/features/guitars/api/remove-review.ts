import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import {
  invalidateSoundProfiles,
  soundProfileKeys,
} from './sound-profile-query-keys';

export function useRemoveReview(guitarId: number, userId: number) {
  return useMutation({
    mutationKey: soundProfileKeys.reviewWrite(guitarId, userId),
    networkMode: 'always',
    mutationFn: async () => {
      const session = getSession();
      if (session.user?.id !== userId)
        throw new Error('Sign in with the same account before continuing.');
      await request(
        `guitars/${guitarId}/sound-profiles/mine/review`,
        z.undefined(),
        { method: 'DELETE' },
      );
      assertCurrentSession(session.user.token);
    },
    onSuccess: () => invalidateSoundProfiles(guitarId),
  });
}
