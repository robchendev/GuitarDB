import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { RevisionLink } from '@/components/entities/revision-link';
import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import { usePagination } from '@/hooks/use-pagination';
import { readableDate } from '@/utils/dates';

import { getRecentChangesQueryOptions } from '../api/get-recent-changes';

import styles from './recent-changes.module.css';

export function RecentChanges() {
  const { page, setPage } = usePagination();
  const changes = useQuery(getRecentChangesQueryOptions(page));
  return (
    <EntityDirectory
      title="Recent changes"
      search={null}
      feedback={
        changes.isError && (
          <ErrorPanel
            error={changes.error}
            retry={() => void changes.refetch()}
          />
        )
      }
      page={page}
      pageSize={20}
      pagination={changes.data?.pagination}
      loading={changes.isFetching}
      onPage={setPage}
      itemCount={changes.data?.items.length}
      emptyMessage="No published changes found."
      tableClassName={styles.table}
      headings={
        <>
          <th scope="col">Revision</th>
          <th scope="col">Type</th>
          <th scope="col">Entry</th>
          <th scope="col">Author</th>
          <th scope="col">Published</th>
          <th scope="col">Comment</th>
        </>
      }
    >
      {changes.data?.items.map((change) => (
        <tr key={change.id}>
          <td>
            <RevisionLink revision={change} />
          </td>
          <td>{change.entityType}</td>
          <td title={change.entityName}>{change.entityName}</td>
          <td title={change.createdBy ?? undefined}>
            {change.createdBy ? (
              <Link to={`/users/${encodeURIComponent(change.createdBy)}`}>
                {change.createdBy}
              </Link>
            ) : (
              '[deleted]'
            )}
          </td>
          <td>{readableDate(change.updatedAt ?? change.createdAt)}</td>
          <td title={change.comment}>{change.comment}</td>
        </tr>
      ))}
    </EntityDirectory>
  );
}
