import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';

import { invalidateSoundProfiles } from './sound-profile-query-keys';

export function useSetReviewVisibility(guitarId: number) {
  return useMutation({
    mutationFn: ({
      userId,
      isHidden,
      rowVersion,
    }: {
      userId: number;
      isHidden: boolean;
      rowVersion: number;
    }) =>
      request(`moderation/reviews/${guitarId}/${userId}`, z.number(), {
        method: 'PUT',
        body: JSON.stringify({ isHidden, rowVersion }),
      }),
    onSuccess: () =>
      Promise.all([
        invalidateSoundProfiles(guitarId),
        queryClient.invalidateQueries({ queryKey: ['moderation-audit'] }),
      ]),
  });
}
