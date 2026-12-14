import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';

import { RevisionLink } from '@/components/entities/revision-link';
import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import actions from '@/components/ui/actions.module.css';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { canModerate } from '@/utils/roles';

import { getRecentChangesQueryOptions } from '../api/get-recent-changes';
import { useMarkReviewed } from '../api/mark-reviewed';

export function RecentChanges() {
  const { user, roles } = useAuth();
  const moderator = canModerate(roles);
  const { page, setPage } = usePagination();
  const [unreviewed, setUnreviewed] = useState(false);
  const changes = useQuery(
    getRecentChangesQueryOptions(
      page,
      user?.id ?? null,
      moderator && unreviewed,
    ),
  );
  const review = useMarkReviewed();
  return (
    <EntityDirectory
      title="Recent changes"
      search={
        moderator ? (
          <label>
            <input
              type="checkbox"
              checked={unreviewed}
              onChange={(event) => {
                setUnreviewed(event.target.checked);
                setPage(1);
              }}
            />{' '}
            Unreviewed only
          </label>
        ) : null
      }
      feedback={
        <>
          {changes.isError && (
            <ErrorPanel
              error={changes.error}
              retry={() => void changes.refetch()}
            />
          )}
          {review.isError && (
            <ErrorPanel
              error={review.error}
              retry={() => void changes.refetch()}
            />
          )}
        </>
      }
      page={page}
      pageSize={20}
      pagination={changes.data?.pagination}
      loading={changes.isFetching}
      onPage={setPage}
      itemCount={changes.data?.items.length}
      emptyMessage="No published changes found."
      headings={
        <>
          <th scope="col">Revision</th>
          <th scope="col">Type</th>
          <th scope="col">Entry</th>
          <th scope="col">Author</th>
          <th scope="col">Published</th>
          <th scope="col">Comment</th>
          {moderator && <th scope="col">Review</th>}
        </>
      }
    >
      {changes.data?.items.map((change) => (
        <tr key={change.id}>
          <td>
            <RevisionLink revision={change} />
          </td>
          <td>{change.entityType}</td>
          <td>{change.entityName}</td>
          <td>
            {change.createdBy ? (
              <Link to={`/users/${encodeURIComponent(change.createdBy)}`}>
                {change.createdBy}
              </Link>
            ) : (
              'Deleted account'
            )}
          </td>
          <td>{readableDate(change.updatedAt ?? change.createdAt)}</td>
          <td>{change.comment}</td>
          {moderator && (
            <td>
              {change.reviewedAt ? (
                'Reviewed'
              ) : (
                <button
                  className={actions.secondary}
                  type="button"
                  disabled={review.isPending}
                  aria-label={`Mark revision ${change.id} reviewed`}
                  onClick={() =>
                    review.mutate({
                      id: change.id,
                      rowVersion: change.rowVersion,
                    })
                  }
                >
                  Mark reviewed
                </button>
              )}
            </td>
          )}
        </tr>
      ))}
    </EntityDirectory>
  );
}
