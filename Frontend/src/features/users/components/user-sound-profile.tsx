import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { ErrorPanel } from '@/components/errors/error-panel';
import { SoundProfileRatings } from '@/components/sound-profile/sound-profile-ratings';
import actions from '@/components/ui/actions.module.css';
import type { SoundProfileValues } from '@/lib/sound-profile/values';

import { getSoundProfilePreferenceQueryOptions } from '../api/get-sound-profile-preference';

import { SoundProfilePreferenceEditor } from './sound-profile-preference-editor';

export function UserSoundProfile({
  userId,
  username,
  isOwner,
  publicPreference,
}: {
  userId: number;
  username: string;
  isOwner: boolean;
  publicPreference: SoundProfileValues | null;
}) {
  return (
    <>
      <h2>Ideal sound profile</h2>
      {isOwner ? (
        <OwnSoundProfile userId={userId} username={username} />
      ) : publicPreference ? (
        <SoundProfileRatings
          profile={publicPreference}
          label="Preferred traits"
        />
      ) : (
        <p>No public sound profile preference.</p>
      )}
    </>
  );
}

function OwnSoundProfile({
  userId,
  username,
}: {
  userId: number;
  username: string;
}) {
  const [editing, setEditing] = useState(false);
  const restoreFocus = useRef(false);
  const query = useQuery(getSoundProfilePreferenceQueryOptions(userId));
  if (!query.data) {
    if (query.isError)
      return (
        <ErrorPanel error={query.error} retry={() => void query.refetch()} />
      );
    return <p role="status">Loading your sound profile preference...</p>;
  }

  const preference = query.data.preference;
  return editing ? (
    <SoundProfilePreferenceEditor
      userId={userId}
      username={username}
      preference={preference}
      onDone={() => {
        restoreFocus.current = true;
        setEditing(false);
      }}
    />
  ) : (
    <>
      {query.isError && (
        <ErrorPanel error={query.error} retry={() => void query.refetch()} />
      )}
      {preference ? (
        <>
          <p>
            {preference.isPrivate
              ? 'Private. Only you can see this.'
              : 'Public. Anyone can see this on your profile.'}
          </p>
          <SoundProfileRatings
            profile={preference.traits}
            label="Your preferred traits"
          />
        </>
      ) : (
        <p>You haven't added a sound profile preference yet.</p>
      )}
      <div>
        <button
          ref={(button) => {
            if (button && restoreFocus.current) {
              restoreFocus.current = false;
              button.focus();
            }
          }}
          className={actions.secondary}
          type="button"
          onClick={() => setEditing(true)}
        >
          {preference ? 'Edit ideal sound profile' : 'Add ideal sound profile'}
        </button>
      </div>
    </>
  );
}
