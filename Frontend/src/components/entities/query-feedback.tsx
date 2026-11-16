import type { UseQueryResult } from '@tanstack/react-query';

import { ErrorPanel } from '@/components/errors/error-panel';

export function QueryFeedback({
  query,
  loading,
}: {
  query: Pick<UseQueryResult, 'isFetching' | 'error' | 'refetch'>;
  loading?: string;
}) {
  return (
    <>
      {loading && query.isFetching && <p role="status">{loading}</p>}
      {query.error && (
        <ErrorPanel error={query.error} retry={() => void query.refetch()} />
      )}
    </>
  );
}
