import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';

import { RevisionLink } from '@/components/entities/revision-link';
import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import { usePagination } from '@/hooks/use-pagination';
import { readableDate } from '@/utils/dates';

import { getApprovedRevisionsQueryOptions } from '../api/get-approved-revisions';

import styles from './moderation-queue.module.css';

export function ApprovedRevisions() {
  const pagination = usePagination();
  const location = useLocation();
  const revisions = useQuery(
    getApprovedRevisionsQueryOptions({
      page: pagination.page,
      pageSize: pagination.pageSize,
    }),
  );
  const items = revisions.isError ? undefined : revisions.data?.items;
  return (
    <EntityDirectory
      title="My approvals"
      search={null}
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
      itemCount={items?.length}
      tableClassName={styles.table}
      emptyMessage="No approved revisions found."
      headings={
        <>
          {[
            'Revision',
            'Type',
            'Entry',
            'Version',
            'Author',
            'Approved',
            'Comment',
          ].map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </>
      }
    >
      {items?.map((revision) => (
        <tr key={revision.id}>
          <td>
            <RevisionLink
              revision={revision}
              returnTo={location.pathname + location.search}
            />
          </td>
          <td>{revision.entityType}</td>
          <td>{revision.entityName}</td>
          <td>{revision.version === null ? '' : `v${revision.version}`}</td>
          <td>
            {revision.createdBy ? (
              <Link to={`/users/${encodeURIComponent(revision.createdBy)}`}>
                @{revision.createdBy}
              </Link>
            ) : (
              'Deleted account'
            )}
          </td>
          <td>{readableDate(revision.updatedAt)}</td>
          <td>{revision.comment}</td>
        </tr>
      ))}
    </EntityDirectory>
  );
}
