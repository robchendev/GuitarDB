import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { MdRestartAlt } from 'react-icons/md';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { useContributionPermissions } from '@/lib/contribution-permissions';

import { useRemoveSoundProfileVote } from '../api/remove-sound-profile-vote';
import { useSaveSoundProfile } from '../api/save-sound-profile';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '../constants/sound-profile-traits';
import {
  emptySoundProfile,
  soundProfileValuesSchema,
  type SoundProfileDrafts,
  type SoundProfileTrait,
  type SoundProfileValues,
  type SoundProfileVote,
} from '../types/sound-profile';

import { SoundProfileTraitRow } from './sound-profile-trait-row';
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
  const id = useId();
  const draftKey = `${guitarId}:${userId}`;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { control, getValues, setValue, setFocus, handleSubmit, reset } =
    useForm<SoundProfileValues>({
      resolver: zodResolver(soundProfileValuesSchema),
      defaultValues: soundProfileValuesSchema.parse(
        drafts.get(draftKey) ?? profile ?? emptySoundProfile,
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

  function change(trait: SoundProfileTrait, value: number | null) {
    setValue(trait, value, { shouldDirty: true });
    drafts.set(draftKey, { ...getValues() });
  }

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
          if (busy || votingBlocked || (!hasAnswer && !hasSavedVote)) return;
          if (Object.values(input).every((value) => value === null)) {
            remove.mutate(undefined, {
              onSuccess: () => finish(emptySoundProfile, 'Vote removed.'),
            });
            return;
          }
          save.mutate(input, {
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
      <p id={`${id}-hint`}>
        Click a scale or use arrow keys to rate. Press Space to select the
        current value; Reset leaves a trait unanswered.
      </p>
      <fieldset disabled={busy} className={styles.fields}>
        <legend className={styles.visuallyHidden}>Your trait ratings</legend>
        {soundProfileTraits.map((trait) => (
          <Controller
            key={trait.key}
            name={trait.key}
            control={control}
            render={({ field }) => (
              <SoundProfileTraitRow
                trait={trait}
                detail={
                  <output
                    className={styles.answer}
                    htmlFor={`${id}-${trait.key}`}
                  >
                    {field.value === null
                      ? 'Unanswered'
                      : getSoundProfileDisplayValue(field.value)}
                  </output>
                }
                action={
                  <button
                    className={styles.reset}
                    type="button"
                    aria-label={`Reset ${trait.label}`}
                    disabled={field.value === null || votingBlocked}
                    onClick={() => change(trait.key, null)}
                  >
                    <MdRestartAlt aria-hidden="true" />
                  </button>
                }
              >
                {({ labelId, hintId }) => (
                  <>
                    <input
                      id={`${id}-${trait.key}`}
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      className={styles.slider}
                      data-unanswered={field.value === null || undefined}
                      type="range"
                      disabled={votingBlocked}
                      min={-5}
                      max={5}
                      step={1}
                      value={getSoundProfileDisplayValue(field.value ?? 5)}
                      aria-labelledby={labelId}
                      aria-valuetext={
                        field.value === null
                          ? 'Unanswered'
                          : `${getSoundProfileDisplayValue(field.value)}, ${trait.low} to ${trait.high}`
                      }
                      aria-describedby={`${id}-${trait.key}-scale ${hintId} ${id}-hint`}
                      onChange={(event) =>
                        change(trait.key, Number(event.currentTarget.value) + 5)
                      }
                      onClick={(event) =>
                        change(trait.key, Number(event.currentTarget.value) + 5)
                      }
                      onKeyDown={(event) => {
                        if (event.key === ' ') {
                          event.preventDefault();
                          change(
                            trait.key,
                            Number(event.currentTarget.value) + 5,
                          );
                        }
                      }}
                    />
                    <div
                      className={styles.endpoints}
                      id={`${id}-${trait.key}-scale`}
                    >
                      <span>{trait.low} (-5)</span>
                      <span>{trait.high} (+5)</span>
                    </div>
                  </>
                )}
              </SoundProfileTraitRow>
            )}
          />
        ))}
        {!hasAnswer && !hasSavedVote && <p>Rate at least one trait.</p>}
        <div className={styles.actions}>
          <button
            className={actions.primary}
            type="submit"
            disabled={votingBlocked || (!hasAnswer && !hasSavedVote)}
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
