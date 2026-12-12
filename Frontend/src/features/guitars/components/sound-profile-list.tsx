import { useQuery } from '@tanstack/react-query';
import { Fragment, useId, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { canModerate } from '@/utils/roles';

import { useDeleteSoundProfile } from '../api/delete-sound-profile';
import { getSoundProfilesQueryOptions } from '../api/get-sound-profiles';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '../constants/sound-profile-traits';

import styles from './sound-profiles.module.css';

export function SoundProfileList({ guitarId }: { guitarId: number }) {
  const id = useId();
  const { user, roles } = useAuth();
  const moderator = canModerate(roles);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<number | null>(null);
  const result = useQuery(getSoundProfilesQueryOptions(guitarId, page));
  const remove = useDeleteSoundProfile(guitarId, user?.id ?? 0);
  const pagination = result.data?.pagination;
  const lastPage = pagination ? Math.max(1, pagination.totalPages) : null;

  if (lastPage !== null && page > lastPage) {
    setPage(lastPage);
    return null;
  }

  return (
    <section className={styles.section} aria-label="Individual sound profiles">
      {result.isFetching && <p role="status">Loading sound profiles...</p>}
      {result.isError && (
        <ErrorPanel error={result.error} retry={() => void result.refetch()} />
      )}
      {result.data && (
        <>
          {result.data.items.length === 0 && (
            <p>No sound profiles have been published yet.</p>
          )}
          {result.data.items.length > 0 && (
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
                  {result.data.items.map((profile) => {
                    const name = profile.username ?? `User #${profile.userId}`;
                    const contributorId = `${id}-${profile.userId}-name`;
                    return (
                      <Fragment key={profile.userId}>
                        <tr>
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
                          {soundProfileTraits.map(
                            ({ key, low, high, twoSided }) => {
                              const value =
                                profile[key] === null
                                  ? null
                                  : getSoundProfileDisplayValue(
                                      profile[key],
                                      twoSided,
                                    );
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
                            },
                          )}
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
                              {profile.userId !== user?.id &&
                                (deleting === profile.userId ? (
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
                                              toast.success(
                                                'Sound profile deleted.',
                                              );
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
                                ))}
                            </td>
                          )}
                        </tr>
                        {profile.review && (
                          <tr>
                            <td
                              colSpan={moderator ? 11 : 10}
                              headers={contributorId}
                            >
                              <details className={styles.reviewDisclosure}>
                                <summary>
                                  Review
                                  <span className={styles.visuallyHidden}>
                                    {' '}
                                    by {name}
                                  </span>
                                </summary>
                                <p className={styles.review}>
                                  {profile.review}
                                </p>
                              </details>
                            </td>
                          </tr>
                        )}
                      </Fragment>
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
    </section>
  );
}
