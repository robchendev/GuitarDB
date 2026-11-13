import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation, useOutletContext } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';

import { getUserRevisionsQueryOptions } from '../api/get-user-revisions';
import { statusFilterSchema } from '../types/revisions';
import type { Member } from '../types/user';

import { StatusFilters, UserHistoryView } from './user-history-view';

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
    <UserHistoryView
      title={
        contributions
          ? `Contribution History: ${member.username}`
          : `Pending Revisions for ${member.username}`
      }
      items={result.data?.items}
      page={pagination.page}
      pageSize={pagination.pageSize}
      pagination={result.data?.pagination}
      loading={result.isFetching}
      onPage={pagination.setPage}
      contributions={contributions}
      filters={
        !contributions && (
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
        )
      }
      feedback={
        <>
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
        </>
      }
    />
  );
}
