import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import { SoundProfileTraitInputs } from '@/components/sound-profile/sound-profile-trait-inputs';
import actions from '@/components/ui/actions.module.css';
import {
  emptySoundProfile,
  soundProfileInputSchema,
  type SoundProfileValues,
} from '@/lib/sound-profile/values';

import { useChangeSoundProfilePreference } from '../api/change-sound-profile-preference';
import type { SoundProfilePreference } from '../types/profile';

import styles from './user-profile.module.css';

export function SoundProfilePreferenceEditor({
  userId,
  username,
  preference,
  onDone,
}: {
  userId: number;
  username: string;
  preference: SoundProfilePreference | null;
  onDone: () => void;
}) {
  const [isPrivate, setIsPrivate] = useState(preference?.isPrivate ?? false);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const { control, handleSubmit, setFocus } = useForm<SoundProfileValues>({
    resolver: zodResolver(soundProfileInputSchema),
    defaultValues: preference?.traits ?? emptySoundProfile,
  });
  const values = useWatch({ control });
  const hasAnswer = Object.values(values).some((value) => value != null);
  const change = useChangeSoundProfilePreference(userId, username);
  useEffect(() => setFocus('tone'), [setFocus]);

  function save(input: SoundProfilePreference | null) {
    if (change.isPending) return;
    change.mutate(input, {
      onSuccess: () => {
        toast.success(
          input
            ? 'Sound profile preference saved.'
            : 'Sound profile preference removed.',
        );
        onDone();
      },
    });
  }

  return (
    <form
      className={styles.preferenceEditor}
      aria-label="Edit ideal sound profile"
      aria-busy={change.isPending}
      onSubmit={(event) =>
        void handleSubmit((traits) => save({ traits, isPrivate }))(event)
      }
    >
      <SoundProfileTraitInputs control={control} disabled={change.isPending} />
      {!hasAnswer && <p>Rate at least one trait.</p>}
      <label>
        <input
          type="checkbox"
          checked={isPrivate}
          onChange={(event) => setIsPrivate(event.currentTarget.checked)}
          disabled={change.isPending}
        />{' '}
        Keep my sound profile preference private
      </label>
      <div className={styles.actions}>
        <button
          className={actions.primary}
          disabled={!hasAnswer || change.isPending}
          type="submit"
        >
          Save preference
        </button>
        <button
          className={actions.secondary}
          disabled={change.isPending}
          type="button"
          onClick={onDone}
        >
          Cancel
        </button>
        {preference && !confirmRemoval && (
          <button
            className={actions.secondary}
            disabled={change.isPending}
            type="button"
            onClick={() => setConfirmRemoval(true)}
          >
            Remove preference
          </button>
        )}
      </div>
      {confirmRemoval && (
        <>
          <p>Remove your ideal sound profile?</p>
          <div className={styles.actions}>
            <button
              className={actions.secondary}
              disabled={change.isPending}
              type="button"
              onClick={() => save(null)}
            >
              Confirm removal
            </button>
            <button
              className={actions.secondary}
              disabled={change.isPending}
              type="button"
              onClick={() => setConfirmRemoval(false)}
            >
              Keep preference
            </button>
          </div>
        </>
      )}
      {change.isError && <ErrorPanel error={change.error} />}
    </form>
  );
}
