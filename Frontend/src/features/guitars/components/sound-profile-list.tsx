import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { canModerate } from '@/utils/roles';

import { useDeleteSoundProfile } from '../api/delete-sound-profile';
import { getSoundProfilesQueryOptions } from '../api/get-sound-profiles';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '../constants/sound-profile-traits';

import { SoundProfileBar } from './sound-profile-bar';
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
      <h3>Individual sound profiles</h3>
      {result.isFetching && <p role="status">Loading sound profiles...</p>}
      {result.isError && (
        <ErrorPanel error={result.error} retry={() => void result.refetch()} />
      )}
      {result.data && (
        <>
          {result.data.items.length === 0 && (
            <p>No sound profiles have been published yet.</p>
          )}
          <ul className={styles.profiles}>
            {result.data.items.map((profile) => {
              const name = profile.username ?? `User #${profile.userId}`;
              return (
                <li key={profile.userId} className={styles.profile}>
                  <div className={styles.profileHeading}>
                    <h4 id={`${id}-${profile.userId}-name`}>
                      {profile.username ? (
                        <Link
                          to={`/users/${encodeURIComponent(profile.username)}`}
                        >
                          {profile.username}
                        </Link>
                      ) : (
                        name
                      )}
                    </h4>
                    <p>
                      Updated{' '}
                      <time dateTime={profile.updatedAt}>
                        {readableDate(profile.updatedAt)}
                      </time>
                    </p>
                  </div>
                  {profile.review && (
                    <p className={styles.review}>{profile.review}</p>
                  )}
                  <dl className={styles.ratings}>
                    {soundProfileTraits.map(
                      ({ key, label, low, high, twoSided }) => {
                        const value =
                          profile[key] === null
                            ? null
                            : getSoundProfileDisplayValue(
                                profile[key],
                                twoSided,
                              );
                        const labelId = `${id}-${profile.userId}-${key}`;
                        return (
                          <div key={key}>
                            <dt id={labelId}>{label}</dt>
                            <dd>
                              <span aria-hidden="true">{low}</span>
                              <SoundProfileBar
                                value={value}
                                twoSided={twoSided}
                                labelId={`${id}-${profile.userId}-name ${labelId}`}
                                valueText={
                                  value === null
                                    ? undefined
                                    : `${value}, ${low} to ${high}`
                                }
                              />
                              <span aria-hidden="true">{high}</span>
                              <span
                                className={styles.profileValue}
                                aria-hidden={value !== null || undefined}
                              >
                                {value === null ? (
                                  <>
                                    <span aria-hidden="true">-</span>
                                    <span className={styles.visuallyHidden}>
                                      Unanswered
                                    </span>
                                  </>
                                ) : (
                                  value
                                )}
                              </span>
                            </dd>
                          </div>
                        );
                      },
                    )}
                  </dl>
                  {moderator &&
                    profile.userId !== user?.id &&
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
                    ))}
                </li>
              );
            })}
          </ul>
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
