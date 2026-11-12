import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { revisionPath } from '@/config/paths';
import { usePagination } from '@/hooks/use-pagination';
import { readableDate } from '@/utils/dates';
import { routeId } from '@/utils/pagination';

import { getGuitarHistoryQueryOptions } from '../api/get-revision-history';

import { GuitarTabs } from './guitar-tabs';
import styles from './guitar-history.module.css';

export function GuitarHistory() {
  const { id } = useParams();
  const guitarId = routeId(id);
  const pagination = usePagination();
  const result = useQuery(
    getGuitarHistoryQueryOptions(guitarId, {
      page: pagination.page,
      pageSize: pagination.pageSize,
    }),
  );
  if (guitarId === null)
    return <ErrorPanel error={new Error('Invalid guitar ID.')} />;
  return (
    <>
      <GuitarTabs id={guitarId} />
      <h2>
        Revision History{result.data ? ` for Guitar "${result.data.name}"` : ''}
      </h2>
      <PaginationControls
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
      />
      {result.isFetching && <p role="status">Loading history...</p>}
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
                <th scope="col">Version</th>
                <th scope="col">Metadata</th>
                <th scope="col">Date</th>
                <th scope="col">Author</th>
                <th scope="col">Comment</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((revision) => (
                <tr key={revision.id}>
                  <td>
                    {revision.version ? `v${revision.version}` : 'pending'}
                  </td>
                  <td>
                    <Link
                      to={`${revisionPath({ guitarId, id: revision.id })}${revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
                    >
                      r{revision.id}
                    </Link>
                  </td>
                  <td>
                    {readableDate(revision.updatedAt ?? revision.createdAt)}
                  </td>
                  <td>
                    {revision.createdBy ? (
                      <Link
                        to={`/users/${encodeURIComponent(revision.createdBy)}`}
                      >
                        @{revision.createdBy}
                      </Link>
                    ) : (
                      'anonymous'
                    )}
                  </td>
                  <td>{revision.comment}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && <p>No guitar revisions found!</p>}
        </div>
      )}
    </>
  );
}
