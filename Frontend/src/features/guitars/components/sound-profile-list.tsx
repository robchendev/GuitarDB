import { useQuery } from '@tanstack/react-query';
import { useEffect, useId } from 'react';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import traitStyles from '@/components/sound-profile/sound-profile-traits.module.css';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { canModerate } from '@/utils/roles';

import { getSoundProfilesQueryOptions } from '../api/get-sound-profiles';
import {
  getSoundProfileDisplayValue,
  soundProfileTraits,
} from '@/lib/sound-profile/traits';

import styles from './sound-profiles.module.css';
import { DeleteSoundProfile } from './delete-sound-profile';

export function SoundProfileList({ guitarId }: { guitarId: number }) {
  const id = useId();
  const { user, roles } = useAuth();
  const moderator = canModerate(roles);
  const { page, setPage } = usePagination();
  const result = useQuery(
    getSoundProfilesQueryOptions(
      guitarId,
      page,
      moderator ? (user?.id ?? null) : null,
    ),
  );
  const pagination = result.data?.pagination;
  const lastPage = pagination ? Math.max(1, pagination.totalPages) : null;

  useEffect(() => {
    if (lastPage !== null && page > lastPage) setPage(lastPage);
  }, [lastPage, page, setPage]);
  const items = result.data?.items.filter((profile) =>
    soundProfileTraits.some(({ key }) => profile[key] !== null),
  );
  return (
    <section className={styles.section} aria-label="Individual sound profiles">
      {result.isFetching && <p role="status">Loading sound profiles...</p>}
      {result.isError && (
        <ErrorPanel error={result.error} retry={() => void result.refetch()} />
      )}
      {result.data && (
        <>
          {items?.length === 0 && <p>No votes on this page.</p>}
          {items && items.length > 0 && (
            <div
              className={table.scroll}
              role="region"
              aria-label="Recent votes"
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Scrollable results need keyboard access.
              tabIndex={0}
            >
              <table className={`${table.base} ${styles.votesTable}`}>
                <caption className={traitStyles.visuallyHidden}>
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
                        <span className={traitStyles.visuallyHidden}>
                          Actions
                        </span>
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
                                  <span className={traitStyles.visuallyHidden}>
                                    Unanswered
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span aria-hidden="true">{value}</span>
                                  <span className={traitStyles.visuallyHidden}>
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
                            <DeleteSoundProfile
                              guitarId={guitarId}
                              profile={profile}
                            />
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
              loading={result.isFetching}
              onPage={setPage}
            />
          )}
        </>
      )}
    </section>
  );
}
