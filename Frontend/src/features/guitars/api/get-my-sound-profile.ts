import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { soundProfileSchema } from '../types/sound-profile';

import { soundProfileKeys } from './sound-profile-query-keys';

export function getMySoundProfileQueryOptions(
  guitarId: number,
  userId: number | undefined,
) {
  return queryOptions({
    queryKey: soundProfileKeys.mine(guitarId, userId),
    enabled: userId !== undefined,
    queryFn: async ({ signal }) => {
      const session = getSession();
      if (!userId || session.user?.id !== userId)
        throw new Error('Sign in with the account you were using to edit.');
      const result = await request(
        `guitars/${guitarId}/sound-profiles/mine`,
        z.object({ profile: soundProfileSchema.nullable() }),
        { signal },
      );
      assertCurrentSession(session.user.token);
      return result.data;
    },
  });
}
