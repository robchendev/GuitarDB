import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import { SoundProfileTraitInputs } from '@/components/sound-profile/sound-profile-trait-inputs';
import traitStyles from '@/components/sound-profile/sound-profile-traits.module.css';
import actions from '@/components/ui/actions.module.css';
import { useContributionPermissions } from '@/lib/contribution-permissions';
import { soundProfileTraits } from '@/lib/sound-profile/traits';
import {
  emptySoundProfile,
  soundProfileValuesSchema,
  type SoundProfileTrait,
  type SoundProfileValues,
} from '@/lib/sound-profile/values';

import { useRemoveSoundProfileVote } from '../api/remove-sound-profile-vote';
import { useSaveSoundProfile } from '../api/save-sound-profile';
import {
  type SoundProfileDrafts,
  type SoundProfileVote,
} from '../types/sound-profile';

import styles from './sound-profiles.module.css';

export function SoundProfileEditor({
  guitarId,
  userId,
  profile,
  drafts,
  onDone,
}: {
  guitarId: number;
  userId: number;
  profile: SoundProfileVote | null;
  drafts: SoundProfileDrafts;
  onDone: () => void;
}) {
  const draftKey = `${guitarId}:${userId}`;
  const draft = drafts.get(draftKey);
  const [editedTraits, setEditedTraits] = useState<SoundProfileTrait[]>(
    () => draft?.editedTraits ?? [],
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { control, getValues, setFocus, handleSubmit, reset } =
    useForm<SoundProfileValues>({
      resolver: zodResolver(soundProfileValuesSchema),
      defaultValues: soundProfileValuesSchema.parse(
        draft?.values ?? profile ?? emptySoundProfile,
      ),
    });
  const values = useWatch({ control });
  const hasAnswer = soundProfileTraits.some(({ key }) => values[key] != null);
  const hasSavedVote = soundProfileTraits.some(
    ({ key }) => profile?.[key] != null,
  );
  const save = useSaveSoundProfile(guitarId, userId);
  const remove = useRemoveSoundProfileVote(guitarId, userId);
  const busy = save.isPending || remove.isPending;
  const permissions = useContributionPermissions();
  const votingBlocked = permissions.data?.canVote === false;
  useEffect(() => setFocus('tone'), [setFocus]);

  function finish(input: SoundProfileValues, message: string) {
    drafts.delete(draftKey);
    reset(input);
    toast.success(message);
    onDone();
  }

  return (
    <form
      className={styles.editor}
      aria-label="Your sound profile"
      aria-busy={busy}
      onSubmit={(event) => {
        void handleSubmit((input) => {
          if (busy || votingBlocked || editedTraits.length === 0) return;
          const patch: Partial<SoundProfileValues> = {};
          for (const trait of editedTraits) patch[trait] = input[trait];
          save.mutate(patch, {
            onSuccess: () => finish(input, 'Sound profile saved.'),
          });
        })(event);
      }}
    >
      {votingBlocked && <p>Voting is disabled for your account.</p>}
      {permissions.isError && (
        <ErrorPanel
          error={permissions.error}
          retry={() => void permissions.refetch()}
        />
      )}
      <SoundProfileTraitInputs
        control={control}
        disabled={busy || votingBlocked}
        onChange={(trait) => {
          const edited = editedTraits.includes(trait)
            ? editedTraits
            : [...editedTraits, trait];
          setEditedTraits(edited);
          drafts.set(draftKey, {
            values: { ...getValues() },
            editedTraits: edited,
          });
        }}
      />
      <fieldset disabled={busy} className={styles.fields}>
        <legend className={traitStyles.visuallyHidden}>Vote actions</legend>
        {!hasAnswer && !hasSavedVote && editedTraits.length === 0 && (
          <p>Rate at least one trait.</p>
        )}
        <div className={styles.actions}>
          <button
            className={actions.primary}
            type="submit"
            disabled={votingBlocked || editedTraits.length === 0}
          >
            {save.isPending ? 'Saving...' : 'Save sound profile'}
          </button>
          {hasSavedVote && !confirmDelete && (
            <button
              className={actions.secondary}
              type="button"
              onClick={() => setConfirmDelete(true)}
            >
              Remove my vote
            </button>
          )}
        </div>
        {confirmDelete && (
          <div className={styles.confirmation}>
            <p>Remove your sound profile vote?</p>
            <div className={styles.actions}>
              <button
                className={actions.secondary}
                type="button"
                onClick={() =>
                  remove.mutate(undefined, {
                    onSuccess: () => {
                      drafts.delete(draftKey);
                      reset(emptySoundProfile);
                      setConfirmDelete(false);
                      toast.success('Vote removed.');
                      onDone();
                    },
                  })
                }
              >
                {remove.isPending ? 'Deleting...' : 'Confirm delete'}
              </button>
              <button
                className={actions.secondary}
                type="button"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </fieldset>
      {save.isError && <ErrorPanel error={save.error} />}
      {remove.isError && <ErrorPanel error={remove.error} />}
    </form>
  );
}
