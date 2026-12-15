import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import {
  invalidateSoundProfiles,
  soundProfileKeys,
} from './sound-profile-query-keys';

export function useDeleteSoundProfile(
  guitarId: number,
  actorId: number,
  onDeleted?: () => void,
) {
  return useMutation({
    mutationKey: soundProfileKeys.write(guitarId, actorId),
    networkMode: 'always',
    mutationFn: async (target: number) => {
      const session = getSession();
      if (session.user?.id !== actorId)
        throw new Error('Sign in with the same account before continuing.');
      await request(
        `guitars/${guitarId}/sound-profiles/${target}`,
        z.unknown(),
        { method: 'DELETE' },
      );
      assertCurrentSession(session.user.token);
    },
    onSuccess: () => {
      onDeleted?.();
      return invalidateSoundProfiles(guitarId);
    },
  });
}
