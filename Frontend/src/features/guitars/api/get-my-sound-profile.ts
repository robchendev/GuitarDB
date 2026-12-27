import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { mySoundProfileSchema } from '../types/sound-profile';
import type { Guitar } from '../types/guitar';

import { soundProfileKeys } from './sound-profile-query-keys';

export function getMySoundProfileQueryOptions(
  guitarId: number,
  userId: number | undefined,
  eligibleView?: { revisionId: Guitar['baseRevisionId'] },
) {
  return queryOptions({
    queryKey: eligibleView
      ? [
          ...soundProfileKeys.mine(guitarId, userId),
          'eligible',
          eligibleView.revisionId,
        ]
      : soundProfileKeys.mine(guitarId, userId),
    enabled: userId !== undefined,
    queryFn: async ({ signal }) => {
      const session = getSession();
      if (!userId || session.user?.id !== userId)
        throw new Error('Sign in with the account you were using to edit.');
      const result = await request(
        `guitars/${guitarId}/sound-profiles/mine`,
        mySoundProfileSchema,
        { signal },
      );
      assertCurrentSession(session.user.token);
      return result.data;
    },
  });
}
