import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';

import { RevisionLink } from '@/components/entities/revision-link';
import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import { usePagination } from '@/hooks/use-pagination';
import { readableDate } from '@/utils/dates';

import { getPendingRevisionsQueryOptions } from '../api/get-pending-revisions';
import { queueFilterSchema } from '../types/filters';

import { ModerationFilters } from './moderation-filters';
import styles from './moderation-queue.module.css';

export function ModerationQueue() {
  const pagination = usePagination();
  const location = useLocation();
  const rawFilters = {
    entityType: pagination.search.get('type') ?? '',
    name: pagination.search.get('n') ?? '',
  };
  const parsed = queueFilterSchema.safeParse(rawFilters);
  const type = queueFilterSchema.shape.entityType.safeParse(
    rawFilters.entityType,
  );
  const revisions = useQuery({
    ...getPendingRevisionsQueryOptions({
      page: pagination.page,
      pageSize: pagination.pageSize,
      ...(parsed.success ? parsed.data : rawFilters),
    }),
    enabled: parsed.success,
  });
  const unavailable = !parsed.success || revisions.isError;
  return (
    <EntityDirectory
      title="Pending revisions"
      search={
        <ModerationFilters
          key={JSON.stringify(rawFilters)}
          initial={{
            entityType: type.success ? type.data : '',
            name: rawFilters.name,
          }}
          apply={(filters) => {
            if (
              filters.entityType === rawFilters.entityType &&
              filters.name === rawFilters.name &&
              pagination.page === 1
            )
              void revisions.refetch();
            else
              pagination.update(
                { type: filters.entityType, n: filters.name },
                true,
              );
          }}
        />
      }
      feedback={
        <>
          {!parsed.success && (
            <ErrorPanel
              error={
                new Error(
                  'Choose a valid type and an entry name of at most 100 characters.',
                )
              }
            />
          )}
          {revisions.isError && (
            <ErrorPanel
              error={revisions.error}
              retry={() => {
                void revisions.refetch();
              }}
            />
          )}
        </>
      }
      page={pagination.page}
      pageSize={pagination.pageSize}
      pagination={unavailable ? undefined : revisions.data?.pagination}
      loading={revisions.isFetching}
      onPage={pagination.setPage}
      itemCount={unavailable ? undefined : revisions.data?.items.length}
      tableClassName={styles.table}
      emptyMessage={
        rawFilters.entityType || rawFilters.name
          ? 'No pending revisions match your search.'
          : 'No pending revisions.'
      }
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
            <RevisionLink
              revision={revision}
              compare={false}
              returnTo={location.pathname + location.search}
            />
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
