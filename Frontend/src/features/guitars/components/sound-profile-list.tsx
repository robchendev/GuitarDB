import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { canModerate } from '@/utils/roles';

import { useDeleteSoundProfile } from '../api/delete-sound-profile';
import { useSetReviewVisibility } from '../api/set-review-visibility';
import { getSoundProfilesQueryOptions } from '../api/get-sound-profiles';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '../constants/sound-profile-traits';
import type { SoundProfileVote } from '../types/sound-profile';

import styles from './sound-profiles.module.css';

export function SoundProfileList({
  guitarId,
  view,
}: {
  guitarId: number;
  view: 'votes' | 'reviews';
}) {
  const id = useId();
  const { user, roles } = useAuth();
  const moderator = canModerate(roles);
  const { page, setPage } = usePagination();
  const [deleting, setDeleting] = useState<number | null>(null);
  const result = useQuery(
    getSoundProfilesQueryOptions(
      guitarId,
      page,
      moderator ? (user?.id ?? null) : null,
    ),
  );
  const visibility = useSetReviewVisibility(guitarId);
  const remove = useDeleteSoundProfile(guitarId, user?.id ?? 0);
  const pagination = result.data?.pagination;
  const lastPage = pagination ? Math.max(1, pagination.totalPages) : null;

  useEffect(() => {
    if (lastPage !== null && page > lastPage) setPage(lastPage);
  }, [lastPage, page, setPage]);
  const items = result.data?.items.filter((profile) =>
    view === 'reviews'
      ? Boolean(profile.review)
      : soundProfileTraits.some(({ key }) => profile[key] !== null),
  );
  const deleteAction = (profile: SoundProfileVote) => {
    if (!moderator || profile.userId === user?.id) return null;
    const name = profile.username ?? `User #${profile.userId}`;
    return deleting === profile.userId ? (
      <div className={styles.confirmation}>
        <p>Delete the sound profile by {name}?</p>
        <div className={styles.actions}>
          <button
            className={actions.secondary}
            type="button"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(profile.userId, {
                onSuccess: () => {
                  setDeleting(null);
                  toast.success('Sound profile deleted.');
                },
              })
            }
          >
            Confirm delete
          </button>
          <button
            className={actions.secondary}
            type="button"
            disabled={remove.isPending}
            onClick={() => setDeleting(null)}
          >
            Cancel
          </button>
        </div>
      </div>
    ) : (
      <button
        className={actions.secondary}
        type="button"
        disabled={remove.isPending}
        onClick={() => setDeleting(profile.userId)}
      >
        Delete sound profile by {name}
      </button>
    );
  };

  return (
    <section
      className={styles.section}
      aria-label={view === 'reviews' ? 'Reviews' : 'Individual sound profiles'}
    >
      {result.isFetching && (
        <p role="status">
          {view === 'reviews'
            ? 'Loading reviews...'
            : 'Loading sound profiles...'}
        </p>
      )}
      {result.isError && (
        <ErrorPanel error={result.error} retry={() => void result.refetch()} />
      )}
      {result.data && (
        <>
          {items?.length === 0 && (
            <p>
              {view === 'reviews'
                ? 'No reviews on this page.'
                : 'No votes on this page.'}
            </p>
          )}
          {view === 'reviews' && items && items.length > 0 && (
            <ul className={styles.reviews}>
              {items.map((profile) => (
                <li key={profile.userId}>
                  <div className={styles.reviewHeading}>
                    {profile.username ? (
                      <Link
                        to={`/users/${encodeURIComponent(profile.username)}`}
                      >
                        {profile.username}
                      </Link>
                    ) : (
                      `User #${profile.userId}`
                    )}
                    <time
                      dateTime={profile.updatedAt}
                      className={styles.dateCell}
                    >
                      {readableDate(profile.updatedAt)}
                    </time>
                  </div>
                  <p className={styles.review}>{profile.review}</p>
                  {moderator && profile.isHidden && (
                    <p>Hidden from public view.</p>
                  )}
                  {moderator && profile.rowVersion !== undefined && (
                    <button
                      className={actions.secondary}
                      type="button"
                      disabled={visibility.isPending}
                      onClick={() => {
                        if (profile.rowVersion !== undefined)
                          visibility.mutate({
                            userId: profile.userId,
                            isHidden: !profile.isHidden,
                            rowVersion: profile.rowVersion,
                          });
                      }}
                    >
                      {profile.isHidden
                        ? 'Restore review text'
                        : 'Hide review text'}
                    </button>
                  )}
                  {deleteAction(profile)}
                </li>
              ))}
            </ul>
          )}
          {view === 'votes' && items && items.length > 0 && (
            <div
              className={table.scroll}
              role="region"
              aria-label="Recent votes"
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Scrollable results need keyboard access.
              tabIndex={0}
            >
              <table className={`${table.base} ${styles.votesTable}`}>
                <caption className={styles.visuallyHidden}>
                  Recent votes
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={styles.contributorColumn}>
                      Contributor
                    </th>
                    {soundProfileTraits.map(({ key, label, low, high }) => (
                      <th
                        key={key}
                        id={`${id}-${key}`}
                        scope="col"
                        className={styles.traitColumn}
                        title={`${low} to ${high}`}
                      >
                        <span className={styles.rotatedLabel}>{label}</span>
                      </th>
                    ))}
                    <th id={`${id}-updated`} scope="col">
                      Updated
                    </th>
                    {moderator && (
                      <th id={`${id}-actions`} scope="col">
                        <span className={styles.visuallyHidden}>Actions</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {items.map((profile) => {
                    const name = profile.username ?? `User #${profile.userId}`;
                    const contributorId = `${id}-${profile.userId}-name`;
                    return (
                      <tr key={profile.userId}>
                        <th
                          id={contributorId}
                          scope="row"
                          className={styles.contributorColumn}
                        >
                          {profile.username ? (
                            <Link
                              to={`/users/${encodeURIComponent(profile.username)}`}
                            >
                              {profile.username}
                            </Link>
                          ) : (
                            name
                          )}
                        </th>
                        {soundProfileTraits.map(({ key, low, high }) => {
                          const value =
                            profile[key] === null
                              ? null
                              : getSoundProfileDisplayValue(profile[key]);
                          return (
                            <td
                              key={key}
                              headers={`${contributorId} ${id}-${key}`}
                              className={styles.ratingCell}
                            >
                              {value === null ? (
                                <>
                                  <span aria-hidden="true">-</span>
                                  <span className={styles.visuallyHidden}>
                                    Unanswered
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span aria-hidden="true">{value}</span>
                                  <span className={styles.visuallyHidden}>
                                    {value}, {low} to {high}
                                  </span>
                                </>
                              )}
                            </td>
                          );
                        })}
                        <td
                          headers={`${contributorId} ${id}-updated`}
                          className={styles.dateCell}
                        >
                          <time dateTime={profile.updatedAt}>
                            {readableDate(profile.updatedAt)}
                          </time>
                        </td>
                        {moderator && (
                          <td headers={`${contributorId} ${id}-actions`}>
                            {deleteAction(profile)}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {pagination && pagination.totalItems > 0 && (
            <PaginationControls
              page={page}
              pageSize={10}
              pagination={pagination}
              loading={result.isFetching || remove.isPending}
              onPage={(next) => {
                setDeleting(null);
                remove.reset();
                setPage(next);
              }}
            />
          )}
        </>
      )}
      {remove.isError && <ErrorPanel error={remove.error} />}
      {visibility.isError && (
        <ErrorPanel
          error={visibility.error}
          retry={() => void result.refetch()}
        />
      )}
    </section>
  );
}
