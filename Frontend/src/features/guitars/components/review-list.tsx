import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';

import { getReviewsQueryOptions } from '../api/get-reviews';

import styles from './sound-profiles.module.css';

export function ReviewList({ guitarId }: { guitarId: number }) {
  const { user } = useAuth();
  const { page, setPage } = usePagination();
  const query = useQuery(
    getReviewsQueryOptions(guitarId, page, user?.id ?? null),
  );
  const pagination = query.data?.pagination;
  const lastPage = pagination ? Math.max(1, pagination.totalPages) : null;
  useEffect(() => {
    if (lastPage !== null && page > lastPage) setPage(lastPage);
  }, [lastPage, page, setPage]);
  return (
    <section aria-label="Reviews" className={styles.section}>
      {query.isFetching && <p role="status">Loading reviews...</p>}
      {query.isError && (
        <ErrorPanel error={query.error} retry={() => void query.refetch()} />
      )}
      {query.data?.items.length === 0 && <p>No reviews on this page.</p>}
      {query.data && (
        <ul className={styles.reviews}>
          {query.data.items.map((review) => {
            const author = review.username ?? `User #${review.userId}`;
            return (
              <li key={review.userId}>
                <div className={styles.reviewHeading}>
                  {review.username ? (
                    <Link to={`/users/${encodeURIComponent(review.username)}`}>
                      {author}
                    </Link>
                  ) : (
                    author
                  )}
                  <time dateTime={review.updatedAt} className={styles.dateCell}>
                    {readableDate(review.updatedAt, 'short-month')}
                  </time>
                </div>
                <p className={styles.review}>
                  {review.excerpt}
                  {review.hasMore ? '...' : ''}
                </p>
                {review.isHidden && <p>Hidden from public view.</p>}
                <Link
                  to={`/guitars/${guitarId}/reviews/${review.userId}`}
                  aria-label={`Read review by ${author}`}
                >
                  Read review
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {pagination && pagination.totalItems > 0 && (
        <PaginationControls
          page={page}
          pageSize={10}
          pagination={pagination}
          loading={query.isFetching}
          onPage={setPage}
        />
      )}
    </section>
  );
}
