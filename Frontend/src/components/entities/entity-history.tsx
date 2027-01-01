import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { usePagination } from '@/hooks/use-pagination';
import type {
  EntityContentDefinition,
  EntityDiff,
  EntityRecord,
  EntityRevision,
} from '@/types/entities';
import { readableDate } from '@/utils/dates';
import { routeId } from '@/utils/pagination';

import { EntityFrame } from './entity-frame';
import { QueryFeedback } from './query-feedback';
import styles from './entity-history.module.css';

export function EntityHistory({
  entity,
}: {
  entity: Pick<
    EntityContentDefinition<EntityRecord, EntityRevision, EntityDiff>,
    'history' | 'path' | 'label' | 'plural' | 'navigation' | 'showIds'
  >;
}) {
  const { id } = useParams();
  const entityId = routeId(id);
  const pagination = usePagination();
  const result = useQuery(
    entity.history(entityId, {
      page: pagination.page,
      pageSize: pagination.pageSize,
    }),
  );
  if (entityId === null)
    return (
      <ErrorPanel
        error={new Error(`Invalid ${entity.label.toLowerCase()} ID.`)}
      />
    );
  return (
    <>
      <EntityFrame entity={entity} id={entityId} />
      <h2>
        Revision History
        {result.data ? ` | ${result.data.name}` : ''}
      </h2>
      <PaginationControls
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
      />
      <QueryFeedback query={result} loading="Loading history..." />
      {result.data && (
        <div className={table.scroll}>
          <table className={`${table.history} ${styles.table}`}>
            <thead>
              <tr>
                <th scope="col">Version</th>
                {entity.showIds !== false && <th scope="col">Metadata</th>}
                <th scope="col">Date</th>
                <th scope="col">Author</th>
                <th scope="col">Comment</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((revision) => (
                <tr key={revision.id}>
                  <td>
                    {entity.showIds === false ? (
                      <Link
                        to={`${entity.path}/${entityId}/revisions/${revision.id}${revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
                      >
                        {revision.version === null
                          ? revision.status
                          : `v${revision.version}`}
                      </Link>
                    ) : revision.version ? (
                      `v${revision.version}`
                    ) : (
                      'pending'
                    )}
                  </td>
                  {entity.showIds !== false && (
                    <td>
                      <Link
                        to={`${entity.path}/${entityId}/revisions/${revision.id}${revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
                      >
                        r{revision.id}
                      </Link>
                    </td>
                  )}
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
          {!result.data.items.length && (
            <p>No {entity.label.toLowerCase()} revisions found!</p>
          )}
        </div>
      )}
    </>
  );
}
