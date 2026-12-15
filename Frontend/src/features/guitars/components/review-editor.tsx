import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { TextArea } from '@/components/ui/form/text-area';
import { useContributionPermissions } from '@/lib/contribution-permissions';

import { useRemoveReview } from '../api/remove-review';
import { useSaveReview } from '../api/save-review';
import {
  reviewValuesSchema,
  reviewMaxLength,
  type ReviewValues,
} from '../types/reviews';

import styles from './sound-profiles.module.css';

export function ReviewEditor({
  guitarId,
  userId,
  profile,
  drafts,
  onDone,
  onRemoved,
}: {
  guitarId: number;
  userId: number;
  profile: { review: string | null; isHidden?: boolean | undefined } | null;
  drafts: Map<string, string>;
  onDone: () => void;
  onRemoved?: () => void;
}) {
  const id = useId();
  const draftKey = `${guitarId}:${userId}`;
  const [confirmRemove, setConfirmRemove] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    setFocus,
    reset,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewValuesSchema),
    defaultValues: { review: drafts.get(draftKey) ?? profile?.review ?? '' },
  });
  const review = useWatch({ control, name: 'review' });
  const reviewField = register('review');
  const save = useSaveReview(guitarId, userId);
  const remove = useRemoveReview(guitarId, userId);
  const permissions = useContributionPermissions();
  const blocked = permissions.data?.canReview === false;
  const paused =
    permissions.data?.reviewsPaused === true && !permissions.data.isModerator;
  const busy = save.isPending || remove.isPending;
  useEffect(() => setFocus('review'), [setFocus]);

  return (
    <form
      className={styles.editor}
      aria-label="Your review"
      aria-busy={busy}
      onSubmit={(event) =>
        void handleSubmit((input) => {
          if (busy || blocked || paused) return;
          save.mutate(input, {
            onSuccess: () => {
              drafts.delete(draftKey);
              reset(input);
              toast.success('Review saved.');
              onDone();
            },
          });
        })(event)
      }
    >
      {profile?.isHidden && <p>Hidden from public view.</p>}
      {blocked && <p>Review changes are disabled for your account.</p>}
      {paused && !blocked && <p>New or replacement review text is paused.</p>}
      <fieldset disabled={busy}>
        <legend className={styles.visuallyHidden}>Your review</legend>
        <TextArea
          label="Review"
          hint="Up to 10,000 characters, including spaces."
          rows={6}
          maxLength={reviewMaxLength}
          disabled={blocked}
          readOnly={paused}
          aria-describedby={`${id}-count`}
          error={errors.review?.message}
          {...reviewField}
          onChange={(event) => {
            drafts.set(draftKey, event.currentTarget.value);
            void reviewField.onChange(event);
          }}
        />
        <p id={`${id}-count`} className={styles.reviewCount}>
          {review.length.toLocaleString('en-US')} /{' '}
          {reviewMaxLength.toLocaleString('en-US')}
        </p>
        <div className={styles.actions}>
          <button
            className={actions.primary}
            type="submit"
            disabled={blocked || paused || !review.trim()}
          >
            {save.isPending ? 'Saving...' : 'Save review'}
          </button>
          {profile?.review && !confirmRemove && (
            <button
              className={actions.secondary}
              type="button"
              onClick={() => setConfirmRemove(true)}
            >
              Remove my review
            </button>
          )}
        </div>
        {confirmRemove && (
          <div className={styles.confirmation}>
            <p>Remove your review?</p>
            <div className={styles.actions}>
              <button
                className={actions.secondary}
                type="button"
                onClick={() =>
                  remove.mutate(undefined, {
                    onSuccess: () => {
                      drafts.delete(draftKey);
                      reset({ review: '' });
                      toast.success('Review removed.');
                      if (onRemoved) onRemoved();
                      else onDone();
                    },
                  })
                }
              >
                {remove.isPending ? 'Removing...' : 'Confirm removal'}
              </button>
              <button
                className={actions.secondary}
                type="button"
                onClick={() => setConfirmRemove(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </fieldset>
      {permissions.isError && (
        <ErrorPanel
          error={permissions.error}
          retry={() => void permissions.refetch()}
        />
      )}
      {save.isError && <ErrorPanel error={save.error} />}
      {remove.isError && <ErrorPanel error={remove.error} />}
    </form>
  );
}
