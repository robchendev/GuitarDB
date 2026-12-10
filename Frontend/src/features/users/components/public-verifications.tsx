import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';

import { getPublicVerificationsQueryOptions } from '../api/get-public-verifications';

import styles from './verification-editor.module.css';

export function PublicVerifications({ userId }: { userId: number }) {
  const [page, setPage] = useState(1);
  const query = useQuery(
    getPublicVerificationsQueryOptions(userId, { page, pageSize: 20 }),
  );
  return (
    <div className={styles.grants}>
      <h2>Public verifications</h2>
      {query.isPending && <p role="status">Loading public verifications...</p>}
      {query.isError && (
        <ErrorPanel
          error={query.error}
          retry={() => {
            void query.refetch();
          }}
        />
      )}
      {query.data && (
        <>
          {!query.data.items.length && <p>No public verifications.</p>}
          <ul className={styles.list}>
            {query.data.items.map((grant) => (
              <li key={`${grant.entityType}-${grant.entityId}`}>
                <span>
                  {grant.entityType}:{' '}
                  <Link
                    to={`/${grant.entityType.toLowerCase()}s/${grant.entityId}`}
                  >
                    {grant.name} (#{grant.entityId})
                  </Link>
                  {grant.linkedAccount
                    ? ' · Linked account'
                    : grant.extended
                      ? ' · Extended verification'
                      : ' · Verified'}
                </span>
              </li>
            ))}
          </ul>
          {query.data.pagination.totalPages > 1 && (
            <div className={actions.bottomRow}>
              <button
                type="button"
                disabled={page === 1 || query.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous verifications
              </button>
              <span>
                Page {page} of {query.data.pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={
                  page >= query.data.pagination.totalPages || query.isFetching
                }
                onClick={() => setPage(page + 1)}
              >
                Next verifications
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
