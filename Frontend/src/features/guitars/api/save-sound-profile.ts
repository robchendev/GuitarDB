import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import {
  soundProfileValuesSchema,
  type SoundProfileValues,
} from '@/lib/sound-profile/values';
import { assertCurrentSession, getSession } from '@/stores/session';

import {
  invalidateSoundProfiles,
  soundProfileKeys,
} from './sound-profile-query-keys';

export function useSaveSoundProfile(guitarId: number, userId: number) {
  return useMutation({
    mutationKey: soundProfileKeys.write(guitarId, userId),
    networkMode: 'always',
    mutationFn: async (values: Partial<SoundProfileValues>) => {
      const session = getSession();
      if (session.user?.id !== userId)
        throw new Error('Sign in with the account you were using to edit.');
      const input = soundProfileValuesSchema.partial().parse(values);
      await request(
        `guitars/${guitarId}/sound-profiles/mine/vote`,
        z.literal(true),
        {
          method: 'PATCH',
          body: JSON.stringify(input),
        },
      );
      assertCurrentSession(session.user.token);
    },
    onSuccess: () => invalidateSoundProfiles(guitarId),
  });
}
