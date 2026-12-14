import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { MdRestartAlt } from 'react-icons/md';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { TextArea } from '@/components/ui/form/text-area';
import { useContributionPermissions } from '@/lib/contribution-permissions';

import { useDeleteSoundProfile } from '../api/delete-sound-profile';
import { useSaveSoundProfile } from '../api/save-sound-profile';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '../constants/sound-profile-traits';
import {
  emptySoundProfile,
  soundProfileInputSchema,
  soundProfileReviewMaxLength,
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
      resolver: zodResolver(soundProfileInputSchema),
      defaultValues:
        drafts.get(draftKey) ??
        soundProfileValuesSchema.parse(profile ?? emptySoundProfile),
    });
  const values = useWatch({ control });
  const hasAnswer =
    soundProfileTraits.some(({ key }) => values[key] != null) ||
    Boolean(values.review?.trim());
  const save = useSaveSoundProfile(guitarId, userId);
  const remove = useDeleteSoundProfile(guitarId, userId);
  const busy = save.isPending || remove.isPending;
  const permissions = useContributionPermissions();
  const votingBlocked = permissions.data?.canVote === false;
  const reviewBlocked = permissions.data?.canReview === false;
  const reviewPaused =
    permissions.data?.reviewsPaused === true && !permissions.data.isModerator;
  useEffect(() => setFocus('tone'), [setFocus]);

  function change(trait: SoundProfileTrait, value: number | null) {
    setValue(trait, value, { shouldDirty: true });
    drafts.set(draftKey, { ...getValues() });
  }

  return (
    <form
      className={styles.editor}
      aria-label="Your sound profile"
      aria-busy={busy}
      onSubmit={(event) => {
        void handleSubmit((input) => {
          if (busy) return;
          save.mutate(input, {
            onSuccess: () => {
              drafts.delete(draftKey);
              reset(input);
              toast.success('Sound profile saved.');
              onDone();
            },
          });
        })(event);
      }}
    >
      <p>
        {profile?.isHidden
          ? 'Your ratings are public. This review remains hidden until a moderator restores it.'
          : 'Your profile and review are public and publish immediately when saved.'}
      </p>
      {votingBlocked && (
        <p>
          Voting is disabled for your account. Existing ratings must stay
          unchanged.
        </p>
      )}
      {reviewBlocked && (
        <p>
          Review changes are disabled for your account. Existing review text
          must stay unchanged.
        </p>
      )}
      {reviewPaused && !reviewBlocked && (
        <p>
          New or replacement review text is paused. You can remove your review
          or update permitted ratings.
        </p>
      )}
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
        <Controller
          name="review"
          control={control}
          render={({ field, fieldState }) => (
            <div className={styles.reviewField}>
              <TextArea
                label="Review (optional)"
                hint="Up to 10,000 characters, including spaces."
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value ?? ''}
                rows={4}
                disabled={reviewBlocked}
                readOnly={reviewPaused}
                maxLength={soundProfileReviewMaxLength}
                aria-describedby={`${id}-review-count`}
                error={fieldState.error?.message}
                onChange={(event) => {
                  setValue('review', event.currentTarget.value || null, {
                    shouldDirty: true,
                  });
                  drafts.set(draftKey, { ...getValues() });
                }}
              />
              <p id={`${id}-review-count`} className={styles.reviewCount}>
                {(values.review?.length ?? 0).toLocaleString('en-US')} /{' '}
                {soundProfileReviewMaxLength.toLocaleString('en-US')}
              </p>
              {reviewPaused && !reviewBlocked && values.review && (
                <button
                  type="button"
                  className={actions.secondary}
                  onClick={() => {
                    if (
                      !soundProfileTraits.some(({ key }) => values[key] != null)
                    ) {
                      setConfirmDelete(true);
                      return;
                    }
                    setValue('review', null, { shouldDirty: true });
                    drafts.set(draftKey, { ...getValues() });
                  }}
                >
                  Remove my review
                </button>
              )}
            </div>
          )}
        />
        {!hasAnswer && <p>Rate at least one trait or write a review.</p>}
        <div className={styles.actions}>
          <button
            className={actions.primary}
            type="submit"
            disabled={!hasAnswer}
          >
            {save.isPending ? 'Saving...' : 'Save sound profile'}
          </button>
          {profile && !confirmDelete && (
            <button
              className={actions.secondary}
              type="button"
              onClick={() => setConfirmDelete(true)}
            >
              Delete my sound profile
            </button>
          )}
        </div>
        {confirmDelete && (
          <div className={styles.confirmation}>
            <p>Delete your published sound profile and any review?</p>
            <div className={styles.actions}>
              <button
                className={actions.secondary}
                type="button"
                onClick={() =>
                  remove.mutate('mine', {
                    onSuccess: () => {
                      drafts.delete(draftKey);
                      reset(emptySoundProfile);
                      setConfirmDelete(false);
                      toast.success('Sound profile deleted.');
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
