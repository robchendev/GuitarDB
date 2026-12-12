import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';

import { useDeleteSoundProfile } from '../api/delete-sound-profile';
import { useSaveSoundProfile } from '../api/save-sound-profile';
import { soundProfileTraits } from '../constants/sound-profile-traits';
import {
  emptySoundProfile,
  soundProfileInputSchema,
  soundProfileValuesSchema,
  type SoundProfileDrafts,
  type SoundProfileTrait,
  type SoundProfileValues,
  type SoundProfileVote,
} from '../types/sound-profile';

import styles from './sound-profiles.module.css';

export function SoundProfileEditor({
  guitarId,
  userId,
  profile,
  drafts,
}: {
  guitarId: number;
  userId: number;
  profile: SoundProfileVote | null;
  drafts: SoundProfileDrafts;
}) {
  const id = useId();
  const draftKey = `${guitarId}:${userId}`;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { control, getValues, setValue, handleSubmit, reset } =
    useForm<SoundProfileValues>({
      resolver: zodResolver(soundProfileInputSchema),
      defaultValues:
        drafts.get(draftKey) ??
        soundProfileValuesSchema.parse(profile ?? emptySoundProfile),
    });
  const values = useWatch({ control });
  const hasAnswer = Object.values(values).some((value) => value != null);
  const save = useSaveSoundProfile(guitarId, userId);
  const remove = useDeleteSoundProfile(guitarId, userId);
  const busy = save.isPending || remove.isPending;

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
            },
          });
        })(event);
      }}
    >
      <p>
        Rate only the traits you can judge. Your profile is public and
        attributed to you. Save publishes all your answers immediately, without
        revision approval.
      </p>
      <p id={`${id}-hint`}>
        Each scale runs from -5 to +5. Unanswered is different from 0. Move a
        slider or choose Set to 0; Clear leaves that trait unanswered.
      </p>
      <fieldset disabled={busy} className={styles.fields}>
        <legend className={styles.visuallyHidden}>Your trait ratings</legend>
        {soundProfileTraits.map(({ key, label, low, high }) => (
          <Controller
            key={key}
            name={key}
            control={control}
            render={({ field }) => (
              <div className={styles.trait}>
                <div className={styles.traitHeading}>
                  <label htmlFor={`${id}-${key}`}>{label}</label>
                  <output htmlFor={`${id}-${key}`}>
                    {field.value === null ? 'Unanswered' : field.value}
                  </output>
                </div>
                <div className={styles.endpoints} id={`${id}-${key}-scale`}>
                  <span>{low} (-5)</span>
                  <span>{high} (+5)</span>
                </div>
                <input
                  id={`${id}-${key}`}
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  className={styles.slider}
                  data-unanswered={field.value === null || undefined}
                  type="range"
                  min={-5}
                  max={5}
                  step={1}
                  value={field.value ?? 0}
                  aria-valuetext={
                    field.value === null
                      ? 'Unanswered'
                      : `${field.value}, ${low} to ${high}`
                  }
                  aria-describedby={`${id}-${key}-scale ${id}-hint`}
                  onChange={(event) =>
                    change(key, Number(event.currentTarget.value))
                  }
                />
                <div className={styles.traitActions}>
                  <button
                    className={actions.secondary}
                    type="button"
                    aria-label={`Set ${label} to 0`}
                    onClick={() => change(key, 0)}
                  >
                    Set to 0
                  </button>
                  <button
                    className={actions.secondary}
                    type="button"
                    aria-label={`Clear ${label}`}
                    disabled={field.value === null}
                    onClick={() => change(key, null)}
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          />
        ))}
        {!hasAnswer && (
          <p>Answer at least one trait, or delete your sound profile.</p>
        )}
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
            <p>Delete your entire published sound profile?</p>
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
