import { useQuery } from '@tanstack/react-query';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { useAuth } from '@/lib/auth';
import type { RevisionReviewProps } from '@/types/entities';
import { readableDate } from '@/utils/dates';
import { ApiError } from '@/utils/errors';
import { canModerate } from '@/utils/roles';

import { getSubmitterStatisticsQueryOptions } from '../api/get-submitter-statistics';
import { useReviewRevision } from '../api/review-revision';

import styles from './revision-review.module.css';

export function RevisionReview(props: RevisionReviewProps) {
  const { roles, user } = useAuth();
  const moderator = canModerate(roles);
  return moderator ||
    (props.revision.status === 'Pending' &&
      props.revision.createdById === user?.id &&
      props.revision.canApproveOwnRevision) ? (
    <Review {...props} moderator={moderator} />
  ) : null;
}

function Review({
  revision,
  entityId,
  path,
  label,
  ready,
  reload,
  reloading,
  moderator,
}: RevisionReviewProps & { moderator: boolean }) {
  const heading = useId();
  const [reviewed] = useState(revision);
  const [now] = useState(Date.now);
  const [confirmation, setConfirmation] = useState<'approve' | 'reject' | null>(
    null,
  );
  const controls = useRef<HTMLDivElement>(null);
  const lastAction = useRef<'approve' | 'reject' | null>(null);
  useLayoutEffect(() => {
    if (!lastAction.current) return;
    const target = controls.current?.querySelector<HTMLButtonElement>(
      confirmation ? '[data-confirm]' : `[data-action="${lastAction.current}"]`,
    );
    (target?.disabled
      ? controls.current?.querySelector<HTMLButtonElement>('button')
      : target
    )?.focus();
  }, [confirmation]);
  const statistics = useQuery(
    getSubmitterStatisticsQueryOptions(moderator ? reviewed.createdById : null),
  );
  const mutation = useReviewRevision(
    path,
    entityId,
    reviewed.id,
    reviewed.rowVersion,
  );
  const navigate = useNavigate();
  const location = useLocation();
  const state: unknown = location.state;
  const returnTo =
    typeof state === 'object' &&
    state !== null &&
    'moderationReturnTo' in state &&
    typeof state.moderationReturnTo === 'string' &&
    (state.moderationReturnTo === '/moderation' ||
      state.moderationReturnTo.startsWith('/moderation?') ||
      state.moderationReturnTo === '/moderation/approved' ||
      state.moderationReturnTo.startsWith('/moderation/approved?'))
      ? state.moderationReturnTo
      : '/moderation';
  const conflict =
    revision.status === 'Pending' &&
    (revision.rowVersion !== reviewed.rowVersion ||
      (mutation.error instanceof ApiError && mutation.error.status === 409));
  const pending = mutation.isPending || reloading;
  const blocked =
    revision.dependencies?.some(
      (item) => item.status !== 'Committed' || item.entityId === null,
    ) ?? false;
  const eligible =
    ready && revision.status === 'Pending' && !conflict && !pending;
  const stats = statistics.data;
  return (
    <section className={styles.review} aria-labelledby={heading}>
      <h2 id={heading}>
        {moderator ? 'Moderator review' : 'Approve your revision'}
      </h2>
      {moderator ? (
        <>
          <Link to={returnTo}>
            {returnTo.startsWith('/moderation/approved')
              ? 'Back to my approvals'
              : 'Back to pending revisions'}
          </Link>
          <h3>
            Submitter
            {reviewed.createdBy && (
              <>
                :{' '}
                <Link to={`/users/${encodeURIComponent(reviewed.createdBy)}`}>
                  @{reviewed.createdBy}
                </Link>
              </>
            )}
          </h3>
          {reviewed.createdById === null ? (
            <p>This account no longer exists.</p>
          ) : (
            <>
              {statistics.isPending && (
                <p role="status">Loading submitter statistics...</p>
              )}
              {statistics.isError && (
                <ErrorPanel
                  error={statistics.error}
                  retry={() => {
                    void statistics.refetch();
                  }}
                />
              )}
              {stats && (
                <dl className={styles.statistics}>
                  <div>
                    <dt>Account created</dt>
                    <dd>{readableDate(stats.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Account age</dt>
                    <dd>
                      {Math.max(
                        0,
                        Math.floor(
                          (now - new Date(stats.createdAt).getTime()) /
                            86_400_000,
                        ),
                      )}{' '}
                      days
                    </dd>
                  </div>
                  <div>
                    <dt>Revisions submitted</dt>
                    <dd>{stats.submitted}</dd>
                  </div>
                  <div>
                    <dt>Approved</dt>
                    <dd>{stats.approved}</dd>
                  </div>
                  <div>
                    <dt>Pending</dt>
                    <dd>{stats.pending}</dd>
                  </div>
                  <div>
                    <dt>Rejected</dt>
                    <dd>{stats.rejected}</dd>
                  </div>
                </dl>
              )}
            </>
          )}
        </>
      ) : (
        <p>
          Review your changes before publishing. Referenced pending entries must
          be approved separately first.
        </p>
      )}
      {mutation.isError && <ErrorPanel error={mutation.error} />}
      {blocked && (
        <p role="alert">
          All referenced entities must be committed and still public before this
          revision can be approved. Reload the review after they are approved,
          or edit this revision to replace unavailable references.
        </p>
      )}
      {conflict && (
        <p role="alert">
          This revision changed after you opened the review. Reload and review
          its current contents before deciding.
        </p>
      )}
      {!ready && !reloading && revision.status === 'Pending' && (
        <p role="alert">
          The review comparison is incomplete or out of date.{' '}
          <Link
            to={`${path}/${entityId ?? 'new'}/revisions/${revision.id}`}
            state={state}
          >
            Open current review
          </Link>{' '}
          before deciding.
        </p>
      )}
      {revision.status !== 'Pending' && (
        <p role="status">
          This revision is {revision.status.toLowerCase()} and cannot be
          moderated.
        </p>
      )}
      <div className={actions.bottomRow} ref={controls}>
        <button
          type="button"
          className={actions.secondary}
          disabled={pending}
          onClick={reload}
        >
          Reload review
        </button>
        {confirmation ? (
          <>
            <p>
              {confirmation === 'approve'
                ? `Approve revision #${reviewed.id} and publish its ${label.toLowerCase()} changes?`
                : `Reject revision #${reviewed.id} without changing the public ${label.toLowerCase()}?`}
            </p>
            <button
              type="button"
              className={actions.secondary}
              disabled={pending}
              onClick={() => {
                setConfirmation(null);
                mutation.reset();
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              data-confirm
              className={actions.primary}
              disabled={!eligible || (confirmation === 'approve' && blocked)}
              onClick={() =>
                mutation.mutate(confirmation, {
                  onSuccess: (approvedId) => {
                    toast.success(
                      confirmation === 'approve'
                        ? 'Revision approved.'
                        : 'Revision rejected.',
                    );
                    setConfirmation(null);
                    if (approvedId !== null)
                      void navigate(
                        `${path}/${approvedId}/revisions/${reviewed.id}`,
                        { replace: true, state },
                      );
                  },
                })
              }
            >
              {mutation.isPending
                ? 'Saving decision...'
                : confirmation === 'approve'
                  ? 'Confirm approval'
                  : 'Confirm rejection'}
            </button>
          </>
        ) : (
          <>
            {moderator && (
              <button
                type="button"
                className={actions.secondary}
                disabled={!eligible}
                data-action="reject"
                onClick={() => {
                  lastAction.current = 'reject';
                  setConfirmation('reject');
                }}
              >
                Reject revision
              </button>
            )}
            <button
              type="button"
              className={actions.primary}
              disabled={!eligible || blocked}
              data-action="approve"
              onClick={() => {
                lastAction.current = 'approve';
                setConfirmation('approve');
              }}
            >
              Approve revision
            </button>
          </>
        )}
      </div>
    </section>
  );
}
