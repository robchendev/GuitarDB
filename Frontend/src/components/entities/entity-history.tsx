import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { usePagination } from '@/hooks/use-pagination';
import { useAuth } from '@/lib/auth';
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

export function EntityHistory<
  T extends EntityRecord,
  R extends EntityRevision,
  D extends EntityDiff,
>({ entity }: { entity: EntityContentDefinition<T, R, D> }) {
  const { id } = useParams();
  const entityId = routeId(id);
  const { user } = useAuth();
  const current = useQuery({
    ...entity.get(entityId ?? 0),
    enabled: Boolean(user) && entityId !== null,
  });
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
        {result.data ? ` for ${entity.label} "${result.data.name}"` : ''}
      </h2>
      <PaginationControls
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
      />
      <QueryFeedback query={result} loading="Loading history..." />
      <QueryFeedback query={current} />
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
                    {user &&
                      revision.status === 'Committed' &&
                      revision.version !== null &&
                      revision.version > 0 &&
                      current.data?.baseRevisionId != null &&
                      revision.id !== current.data.baseRevisionId && (
                        <>
                          {' · '}
                          <Link
                            to={`${entity.path}/${entityId}/edit?revertRevisionId=${revision.id}`}
                          >
                            Revert to this revision
                          </Link>
                        </>
                      )}
                  </td>
                  <td>
                    <Link
                      to={`${entity.path}/${entityId}/revisions/${revision.id}${revision.parentRevisionId ? `/${revision.parentRevisionId}` : ''}`}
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
          {!result.data.items.length && (
            <p>No {entity.label.toLowerCase()} revisions found!</p>
          )}
        </div>
      )}
    </>
  );
}
