import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { reviewValuesSchema, type ReviewValues } from '../types/reviews';

import {
  invalidateSoundProfiles,
  soundProfileKeys,
} from './sound-profile-query-keys';

export function useSaveReview(guitarId: number, userId: number) {
  return useMutation({
    mutationKey: soundProfileKeys.reviewWrite(guitarId, userId),
    networkMode: 'always',
    mutationFn: async (values: ReviewValues) => {
      const session = getSession();
      if (session.user?.id !== userId)
        throw new Error('Sign in with the account you were using to edit.');
      await request(
        `guitars/${guitarId}/sound-profiles/mine/review`,
        z.literal(true),
        {
          method: 'PUT',
          body: JSON.stringify(reviewValuesSchema.parse(values)),
        },
      );
      assertCurrentSession(session.user.token);
    },
    onSuccess: () => invalidateSoundProfiles(guitarId),
  });
}
