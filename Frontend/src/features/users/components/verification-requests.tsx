import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';

import {
  getVerificationRequestsQueryOptions,
  useReviewVerificationRequest,
} from '../api/verification-requests';

import styles from './verification-editor.module.css';

export function VerificationRequests() {
  const [page, setPage] = useState(1);
  const query = useQuery(
    getVerificationRequestsQueryOptions({ page, pageSize: 20 }),
  );
  const mutation = useReviewVerificationRequest();
  return (
    <section
      className={styles.grants}
      aria-label="Pending verification requests"
    >
      <h2>Pending verification requests</h2>
      <p>
        Proof is private to admins. Confirm it independently before approving.
        Guitarist approval links the account; other types receive direct
        verification only.
      </p>
      {query.isPending && <p role="status">Loading requests...</p>}
      {query.isError && (
        <ErrorPanel
          error={query.error}
          retry={() => {
            void query.refetch();
          }}
        />
      )}
      {mutation.error && <ErrorPanel error={mutation.error} />}
      {query.data && (
        <>
          {query.data.items.length === 0 && <p>No pending requests.</p>}
          <ul className={styles.list}>
            {query.data.items.map((request) => (
              <li key={request.id}>
                <article className={styles.request}>
                  <h3>
                    {request.username ? (
                      <Link
                        to={`/admin/verifications/${encodeURIComponent(request.username)}`}
                      >
                        {request.username}
                      </Link>
                    ) : (
                      `User #${request.userId}`
                    )}
                    : {request.entityType} —{' '}
                    <Link
                      to={`/${request.entityType.toLowerCase()}s/${request.entityId}`}
                    >
                      {request.entityName} (#{request.entityId})
                    </Link>
                  </h3>
                  <p>
                    Submitted {new Date(request.createdAt).toLocaleString()}
                  </p>
                  <h4>Proof (admins only)</h4>
                  <p className={styles.proof}>{request.proof}</p>
                  <div className={styles.controls}>
                    <button
                      type="button"
                      className={actions.primary}
                      disabled={mutation.isPending}
                      aria-label={`Approve request ${request.id}`}
                      onClick={() =>
                        mutation.mutate(
                          { id: request.id, approve: true },
                          {
                            onSuccess: () => {
                              setPage(1);
                              toast.success('Request approved.');
                            },
                          },
                        )
                      }
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={mutation.isPending}
                      aria-label={`Reject request ${request.id}`}
                      onClick={() =>
                        mutation.mutate(
                          { id: request.id, approve: false },
                          {
                            onSuccess: () => {
                              setPage(1);
                              toast.success('Request rejected.');
                            },
                          },
                        )
                      }
                    >
                      Reject
                    </button>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          {query.data.pagination.totalPages > 1 && (
            <div className={actions.bottomRow}>
              <button
                type="button"
                disabled={page === 1 || query.isFetching || mutation.isPending}
                onClick={() => setPage(page - 1)}
              >
                Previous requests
              </button>
              <span>
                Page {page} of {query.data.pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={
                  page >= query.data.pagination.totalPages ||
                  query.isFetching ||
                  mutation.isPending
                }
                onClick={() => setPage(page + 1)}
              >
                Next requests
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
