import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useOutletContext, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { SoundProfileRatings } from '@/components/sound-profile/sound-profile-ratings';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import { usePagination } from '@/hooks/use-pagination';
import { readableDate } from '@/utils/dates';

import {
  getUserActivityQueryOptions,
  type UserActivityKind,
} from '../api/get-user-activity';
import type { Member } from '../types/user';

import styles from './user-profile.module.css';

const labels = {
  'sound-profile-votes': 'Sound profile votes',
  'forum-posts': 'Forum posts',
  reviews: 'Reviews',
};

export function UserActivity({ kind }: { kind: UserActivityKind }) {
  const member = useOutletContext<Member>();
  const { username: routeUsername } = useParams();
  const username = member.username ?? routeUsername ?? '';
  const { page, pageSize, setPage } = usePagination();
  const query = useQuery(
    getUserActivityQueryOptions(username, member.id, kind, { page, pageSize }),
  );
  const pagination = query.data?.pagination;
  const lastPage = pagination ? Math.max(1, pagination.totalPages) : null;
  useEffect(() => {
    if (lastPage !== null && page > lastPage) setPage(lastPage);
  }, [lastPage, page, setPage]);

  const label = labels[kind];
  return (
    <section className={styles.activity} aria-labelledby="user-activity-title">
      <h1 id="user-activity-title">
        {label} by {username}
      </h1>
      {query.isFetching && (
        <p role="status">Loading {label.toLowerCase()}...</p>
      )}
      {query.isError && (
        <ErrorPanel error={query.error} retry={() => void query.refetch()} />
      )}
      {query.data?.pagination.totalItems === 0 && (
        <p>No public {label.toLowerCase()}.</p>
      )}
      {!!query.data?.items.length && (
        <ul className={styles.activityList}>
          {query.data.items.map((item) => (
            <li key={item.id}>
              <div>
                <Link to={item.href}>{item.label}</Link>
              </div>
              <time dateTime={item.date}>
                {readableDate(item.date, 'short-month')}
              </time>
              {item.excerpt && <p className={styles.excerpt}>{item.excerpt}</p>}
              {item.traits && (
                <details>
                  <summary>Show ratings</summary>
                  <SoundProfileRatings
                    profile={item.traits}
                    label={`Ratings for ${item.label}`}
                  />
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
      {pagination && pagination.totalItems > 0 && (
        <PaginationControls
          page={page}
          pageSize={pageSize}
          pagination={pagination}
          loading={query.isFetching}
          onPage={setPage}
        />
      )}
    </section>
  );
}
