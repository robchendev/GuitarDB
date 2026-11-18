import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import {
  brandRevisionPath,
  luthierRevisionPath,
  guitaristRevisionPath,
  revisionPath,
} from '@/config/paths';
import type { Pagination } from '@/types/pagination';
import { readableDate } from '@/utils/dates';

import type { UserRevision } from '../types/revisions';
import { statuses, statusFilterSchema } from '../types/revisions';

import styles from './user-history.module.css';

function RevisionLink({ revision }: { revision: UserRevision }) {
  if (
    revision.entityType !== 'Guitar' &&
    revision.entityType !== 'Brand' &&
    revision.entityType !== 'Luthier' &&
    revision.entityType !== 'Guitarist'
  )
    return (
      <span>
        r{revision.id} ({revision.entityType} page unavailable)
      </span>
    );
  if (
    revision.entityId === null &&
    (revision.status === 'Committed' || revision.parentRevisionId !== null)
  )
    return (
      <span>
        r{revision.id} ({revision.entityType.toLowerCase()} deleted)
      </span>
    );
  const path =
    revision.entityType === 'Brand'
      ? brandRevisionPath({ brandId: revision.entityId, id: revision.id })
      : revision.entityType === 'Luthier'
        ? luthierRevisionPath({ luthierId: revision.entityId, id: revision.id })
        : revision.entityType === 'Guitarist'
          ? guitaristRevisionPath({
              guitaristId: revision.entityId,
              id: revision.id,
            })
          : revisionPath({ guitarId: revision.entityId, id: revision.id });
  return (
    <Link
      to={`${path}${revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
    >
      r{revision.id}
    </Link>
  );
}

export function StatusFilters({
  applied,
  apply,
}: {
  applied: z.infer<typeof statusFilterSchema>;
  apply: (values: z.infer<typeof statusFilterSchema>) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(z.object({ statuses: statusFilterSchema })),
    defaultValues: { statuses: applied },
  });
  return (
    <form
      className={styles.filters}
      onSubmit={(event) => {
        void handleSubmit((values) => apply(values.statuses))(event);
      }}
    >
      <fieldset>
        <legend>statuses</legend>
        {statuses.map((status) => (
          <label key={status.value}>
            <input
              type="checkbox"
              value={status.value}
              {...register('statuses')}
            />
            {status.label}
          </label>
        ))}
      </fieldset>
      {errors.statuses && (
        <ErrorPanel error={new Error('Choose a valid revision status.')} />
      )}
      <button type="submit">Requery</button>
    </form>
  );
}

export function UserHistoryView({
  title,
  filters,
  feedback,
  items,
  page,
  pageSize,
  pagination,
  loading,
  onPage,
  contributions,
}: {
  title: string;
  filters: ReactNode;
  feedback: ReactNode;
  items: UserRevision[] | undefined;
  page: number;
  pageSize: number;
  pagination: Pagination | undefined;
  loading: boolean;
  onPage: (page: number) => void;
  contributions: boolean;
}) {
  return (
    <EntityDirectory
      title={title}
      search={filters}
      feedback={feedback}
      page={page}
      pageSize={pageSize}
      pagination={pagination}
      loading={loading}
      onPage={onPage}
      itemCount={items?.length}
      emptyMessage={
        contributions ? 'No contributions found!' : 'No revisions found!'
      }
      tableClassName={styles.table}
      headings={
        <>
          {['Version', 'MetadataID', 'Date', 'Type', 'Name', 'Comment'].map(
            (label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ),
          )}
        </>
      }
    >
      {items?.map((revision) => (
        <tr key={revision.id}>
          <td>{revision.version ? `v${revision.version}` : 'pending'}</td>
          <td>
            <RevisionLink revision={revision} />
          </td>
          <td>{readableDate(revision.updatedAt ?? revision.createdAt)}</td>
          <td>{revision.entityType}</td>
          <td>{revision.entityName}</td>
          <td>{revision.comment}</td>
        </tr>
      ))}
    </EntityDirectory>
  );
}
