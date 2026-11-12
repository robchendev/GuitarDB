import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { usePagination } from '@/hooks/use-pagination';

import { getUsersQueryOptions } from '../api/get-users';

import styles from './user-directory.module.css';

export function UserDirectory() {
  const pagination = usePagination();
  const username = pagination.search.get('u') ?? '';
  const location = useLocation();
  const result = useQuery(
    getUsersQueryOptions(
      { page: pagination.page, pageSize: pagination.pageSize },
      username,
    ),
  );
  return (
    <>
      <h2>User Directory</h2>
      <DirectorySearch
        key={location.search}
        label="Username"
        initial={username}
        maxLength={20}
        inline
        onSearch={(value) => pagination.setFilter('u', value)}
      />
      {username.length > 20 && (
        <ErrorPanel
          error={new Error('Usernames are at most 20 characters long.')}
        />
      )}
      {result.isFetching && <p role="status">Loading users...</p>}
      {result.isError && (
        <ErrorPanel
          error={result.error}
          retry={() => {
            void result.refetch();
          }}
        />
      )}
      {result.data && (
        <div className={`${table.scroll} ${styles.results}`}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Username</th>
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((member) => (
                <tr key={member.id}>
                  <td>
                    {member.username ? (
                      <Link
                        to={`/users/${encodeURIComponent(member.username)}`}
                      >
                        {member.username}
                      </Link>
                    ) : (
                      `Username unavailable (ID: ${member.id})`
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && <p>No users found for your search!</p>}
          <p>
            {result.data.items.length
              ? (pagination.page - 1) * pagination.pageSize + 1
              : 0}
            -
            {result.data.items.length
              ? Math.min(
                  pagination.page * pagination.pageSize,
                  result.data.pagination.totalItems,
                )
              : 0}{' '}
            of {result.data.pagination.totalItems} users.
          </p>
          <PaginationControls
            page={pagination.page}
            pageSize={pagination.pageSize}
            pagination={result.data.pagination}
            loading={result.isFetching}
            onPage={pagination.setPage}
          />
        </div>
      )}
    </>
  );
}
