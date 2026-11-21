import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { guitaristRevisionPath } from '@/config/paths';
import { useAuth } from '@/lib/auth';
import { canModerate } from '@/utils/roles';
import { routeId } from '@/utils/pagination';

import { getDuplicateCandidatesQueryOptions } from '../api/get-duplicate-candidates';
import { getGuitaristRevisionQueryOptions } from '../api/get-revision';

export function GuitaristDuplicateCandidates() {
  const { revisionId1 } = useParams();
  const id = routeId(revisionId1);
  const { roles } = useAuth();
  const moderator = canModerate(roles);
  const [page, setPage] = useState(1);
  const revision = useQuery({
    ...getGuitaristRevisionQueryOptions(id),
    enabled: moderator && id !== null,
  });
  const eligible =
    moderator &&
    id !== null &&
    revision.data?.guitaristId === null &&
    revision.data.parentRevisionId === null &&
    revision.data.status === 'Pending';
  const result = useQuery({
    ...getDuplicateCandidatesQueryOptions(id, page),
    enabled: eligible,
  });
  if (!eligible) return null;
  return (
    <section aria-labelledby="guitarist-duplicate-heading">
      <h2 id="guitarist-duplicate-heading">Possible duplicate Guitarists</h2>
      <p>
        Matching names are suggestions, not proof of a duplicate. Compare the
        descriptions before approving.
      </p>
      {result.isFetching && <p role="status">Loading matching entries...</p>}
      {result.isError && (
        <ErrorPanel
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      )}
      {result.data && (
        <>
          {result.data.items.length === 0 ? (
            <p>No matching names found.</p>
          ) : (
            <ul>
              {result.data.items.map((candidate) => (
                <li
                  key={`${candidate.guitaristId ?? 'new'}-${candidate.revisionId ?? 'live'}`}
                >
                  <Link
                    to={
                      candidate.guitaristId !== null
                        ? `/guitarists/${candidate.guitaristId}`
                        : guitaristRevisionPath({
                            guitaristId: null,
                            id: candidate.revisionId,
                          })
                    }
                  >
                    {candidate.name}
                  </Link>{' '}
                  (
                  {candidate.guitaristId === null
                    ? 'Pending proposal'
                    : 'Existing entry'}
                  ){candidate.description && <p>{candidate.description}</p>}
                </li>
              ))}
            </ul>
          )}
          {result.data.pagination.totalPages > 1 && (
            <div className={actions.bottomRow}>
              <button
                type="button"
                className={actions.secondary}
                disabled={page === 1 || result.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous matches
              </button>
              <span>
                Page {page} of {result.data.pagination.totalPages}
              </span>
              <button
                type="button"
                className={actions.secondary}
                disabled={
                  page >= result.data.pagination.totalPages || result.isFetching
                }
                onClick={() => setPage(page + 1)}
              >
                Next matches
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
