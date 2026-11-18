import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { RevisionLink } from '@/components/entities/revision-link';
import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import { usePagination } from '@/hooks/use-pagination';
import { readableDate } from '@/utils/dates';

import { getPendingRevisionsQueryOptions } from '../api/get-pending-revisions';

export function ModerationQueue() {
  const pagination = usePagination();
  const revisions = useQuery(
    getPendingRevisionsQueryOptions({
      page: pagination.page,
      pageSize: pagination.pageSize,
    }),
  );
  return (
    <EntityDirectory
      title="Pending revisions"
      search={
        <p>Open a revision to compare its changes and review the submitter.</p>
      }
      feedback={
        revisions.isError && (
          <ErrorPanel
            error={revisions.error}
            retry={() => {
              void revisions.refetch();
            }}
          />
        )
      }
      page={pagination.page}
      pageSize={pagination.pageSize}
      pagination={revisions.isError ? undefined : revisions.data?.pagination}
      loading={revisions.isFetching}
      onPage={pagination.setPage}
      itemCount={revisions.isError ? undefined : revisions.data?.items.length}
      emptyMessage="No pending revisions."
      headings={
        <>
          {[
            'Revision',
            'Type',
            'Entry',
            'Change',
            'Author',
            'Submitted',
            'Comment',
          ].map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </>
      }
    >
      {revisions.data?.items.map((revision) => (
        <tr key={revision.id}>
          <td>
            <RevisionLink revision={revision} compare={false} />
          </td>
          <td>{revision.entityType}</td>
          <td>{revision.entityName}</td>
          <td>{revision.parentRevisionId === null ? 'Creation' : 'Update'}</td>
          <td>
            {revision.createdBy ? (
              <Link to={`/users/${encodeURIComponent(revision.createdBy)}`}>
                @{revision.createdBy}
              </Link>
            ) : (
              'Deleted account'
            )}
          </td>
          <td>{readableDate(revision.createdAt)}</td>
          <td>{revision.comment}</td>
        </tr>
      ))}
    </EntityDirectory>
  );
}
