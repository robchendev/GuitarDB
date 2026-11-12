import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useOutletContext } from 'react-router';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { revisionPath } from '@/config/paths';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';

import { getUserRevisionsQueryOptions } from '../api/get-user-revisions';
import type { UserRevision } from '../types/revisions';
import { statuses, statusFilterSchema } from '../types/revisions';
import type { Member } from '../types/user';

import styles from './user-history.module.css';

function RevisionLink({ revision }: { revision: UserRevision }) {
  if (revision.entityType !== 'Guitar')
    return (
      <span>
        r{revision.id} ({revision.entityType} page unavailable)
      </span>
    );
  if (
    revision.entityId === null &&
    (revision.status === 'Committed' || revision.parentRevisionId !== null)
  )
    return <span>r{revision.id} (guitar deleted)</span>;
  return (
    <Link
      to={`${revisionPath({ guitarId: revision.entityId, id: revision.id })}${revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
    >
      r{revision.id}
    </Link>
  );
}

function StatusFilters({
  applied,
  apply,
}: {
  applied: z.infer<typeof statusFilterSchema>;
  apply: (values: string[]) => void;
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

export function UserHistory({ contributions }: { contributions: boolean }) {
  const member = useOutletContext<Member>();
  const { user } = useAuth();
  const location = useLocation();
  const pagination = usePagination();
  const rawStatus = pagination.search.get('status') ?? '';
  const applied = rawStatus ? rawStatus.split(',') : [];
  const parsedStatus = statusFilterSchema.safeParse(applied);
  const valid = parsedStatus.success;
  const result = useQuery({
    ...getUserRevisionsQueryOptions(
      member.id,
      { page: pagination.page, pageSize: pagination.pageSize },
      contributions ? '' : rawStatus,
      contributions,
    ),
    enabled:
      Boolean(user) && (contributions || (user?.id === member.id && valid)),
  });
  if (!user)
    return (
      <Navigate
        replace
        to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search })}`}
      />
    );
  if (!contributions && user.id !== member.id)
    return (
      <ErrorPanel
        error={new Error('You can only view your own My Revisions page.')}
      />
    );
  return (
    <>
      <h2>
        {contributions
          ? `Contribution History: ${member.username}`
          : `Pending Revisions for ${member.username}`}
      </h2>
      <PaginationControls
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
      />
      {!contributions && (
        <StatusFilters
          key={rawStatus}
          applied={parsedStatus.success ? parsedStatus.data : []}
          apply={(values) => {
            const next = values.join(',');
            if (next === rawStatus && pagination.page === 1)
              void result.refetch();
            else pagination.update({ status: next }, true);
          }}
        />
      )}
      {!valid && !contributions && (
        <ErrorPanel
          error={
            new Error(
              'Invalid revision status in the URL. Choose statuses and requery.',
            )
          }
        />
      )}
      {result.isFetching && <p role="status">Loading revisions...</p>}
      {result.isError && (
        <ErrorPanel
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      )}
      {result.data && (
        <div className={table.scroll}>
          <table className={`${table.history} ${styles.table}`}>
            <thead>
              <tr>
                {[
                  'Version',
                  'MetadataID',
                  'Date',
                  'Type',
                  'Name',
                  'Comment',
                ].map((label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((revision) => (
                <tr key={revision.id}>
                  <td>
                    {revision.version ? `v${revision.version}` : 'pending'}
                  </td>
                  <td>
                    <RevisionLink revision={revision} />
                  </td>
                  <td>
                    {readableDate(revision.updatedAt ?? revision.createdAt)}
                  </td>
                  <td>{revision.entityType}</td>
                  <td>{revision.entityName}</td>
                  <td>{revision.comment}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && (
            <p>
              {contributions
                ? 'No contributions found!'
                : 'No revisions found!'}
            </p>
          )}
        </div>
      )}
    </>
  );
}
