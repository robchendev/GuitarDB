import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import {
  preferenceResponseSchema,
  preferenceSchema,
  userProfileSchema,
  type SoundProfilePreference,
} from '../types/profile';

import {
  ownPreferenceKey,
  preferencePath,
} from './get-sound-profile-preference';
import { userProfileKey } from './get-user-profile';

export function useChangeSoundProfilePreference(
  userId: number,
  username: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: SoundProfilePreference | null) => {
      const user = getSession().user;
      if (user?.id !== userId)
        throw new Error('Sign in with the account you were using to edit.');

      const result =
        input === null
          ? await request(preferencePath, z.undefined(), { method: 'DELETE' })
          : await request(preferencePath, preferenceResponseSchema, {
              method: 'PUT',
              body: JSON.stringify(preferenceSchema.parse(input)),
            });
      assertCurrentSession(user.token);
      return { preference: result.data?.preference ?? null, token: user.token };
    },
    onSuccess: async ({ preference, token }) => {
      const ownerKey = ownPreferenceKey(userId);
      const profileKey = userProfileKey(username);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ownerKey }),
        queryClient.cancelQueries({ queryKey: profileKey }),
      ]);
      assertCurrentSession(token);
      queryClient.setQueryData(ownerKey, { preference });
      queryClient.setQueryData<z.infer<typeof userProfileSchema>>(
        profileKey,
        (profile) =>
          profile?.id === userId
            ? {
                ...profile,
                soundProfilePreference:
                  preference?.isPrivate === false ? preference.traits : null,
              }
            : profile,
      );
      void queryClient.invalidateQueries({ queryKey: profileKey });
    },
  });
}
