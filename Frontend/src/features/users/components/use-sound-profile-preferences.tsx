import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ErrorPanel } from '@/components/errors/error-panel';
import type { SoundProfilePreferenceActionProps } from '@/components/sound-profile/sound-profile-filter-preferences';
import { useAuth } from '@/lib/auth';
import { assertCurrentSession, getSession } from '@/stores/session';

import { getSoundProfilePreferenceQueryOptions } from '../api/get-sound-profile-preference';

export function UseSoundProfilePreferences(
  props: SoundProfilePreferenceActionProps,
) {
  const { user } = useAuth();
  return user ? (
    <OwnPreferenceAction key={user.id} userId={user.id} {...props} />
  ) : null;
}

function OwnPreferenceAction({
  userId,
  onUse,
}: SoundProfilePreferenceActionProps & { userId: number }) {
  const client = useQueryClient();
  const options = getSoundProfilePreferenceQueryOptions(userId);
  const query = useQuery({ ...options, enabled: false });
  const action = useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const user = getSession().user;
      if (user?.id !== userId)
        throw new Error('Sign in with the account you were using to edit.');
      const data = query.data ?? (await client.fetchQuery(options));
      assertCurrentSession(user.token);
      return { preference: data.preference, token: user.token };
    },
    onSuccess: ({ preference, token }) => {
      assertCurrentSession(token);
      if (preference) onUse(preference.traits);
    },
  });
  const error = action.error ?? query.error;
  return (
    <>
      <button
        type="button"
        disabled={action.isPending || query.data?.preference === null}
        aria-busy={action.isPending}
        onClick={() => action.mutate()}
      >
        Use my preferences
      </button>
      {action.isPending && (
        <p role="status">Loading your sound profile preference...</p>
      )}
      {error && <ErrorPanel error={error} retry={() => action.mutate()} />}
    </>
  );
}
