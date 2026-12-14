import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { myReviewSchema } from '../types/reviews';

import { soundProfileKeys } from './sound-profile-query-keys';

export function getMyReviewQueryOptions(
  guitarId: number,
  userId: number | undefined,
) {
  return queryOptions({
    queryKey: [...soundProfileKeys.all(guitarId), 'my-review', userId],
    enabled: userId !== undefined,
    queryFn: async ({ signal }) => {
      const session = getSession();
      if (!userId || session.user?.id !== userId)
        throw new Error('Sign in with the account you were using to edit.');
      const result = await request(
        `guitars/${guitarId}/reviews/mine`,
        myReviewSchema,
        { signal },
      );
      assertCurrentSession(session.user.token);
      return result.data;
    },
  });
}
