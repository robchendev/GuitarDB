import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { usePagination } from '@/hooks/use-pagination';

import { getUsersWithRolesQueryOptions } from '../api/get-users-with-roles';
import type { AdminUser } from '../types/roles';

import { RoleDialog } from './role-dialog';
import styles from './user-manager.module.css';

export function UserManager() {
  const pagination = usePagination();
  const username = pagination.search.get('u') ?? '';
  const location = useLocation();
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const result = useQuery(
    getUsersWithRolesQueryOptions(
      { page: pagination.page, pageSize: pagination.pageSize },
      username,
    ),
  );
  return (
    <>
      <h2>User Manager</h2>
      <PaginationControls
        key={pagination.pageSize}
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
        onPageSize={pagination.setPageSize}
      />
      <DirectorySearch
        key={location.search}
        label="Username"
        initial={username}
        maxLength={20}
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
        <div className={table.scroll}>
          <table className={`${table.admin} ${styles.table}`}>
            <thead>
              <tr>
                {['ID', 'Username', 'Active Roles', ''].map((title) => (
                  <th
                    key={title}
                    scope="col"
                    aria-label={title ? undefined : 'Actions'}
                  >
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.data.items.map((member) => (
                <tr key={member.id}>
                  <td>{member.id}</td>
                  <td>{member.username ?? 'Username unavailable'}</td>
                  <td>{[...member.roles].sort().join(', ') || 'None'}</td>
                  <td>
                    <button
                      type="button"
                      aria-label={`Edit roles for ${member.username ?? `user ${member.id}`}`}
                      disabled={member.username === null}
                      onClick={() => setSelected(member)}
                    >
                      Edit Roles
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!result.data.items.length && <p>No users found for your search!</p>}
        </div>
      )}
      {selected && (
        <RoleDialog member={selected} close={() => setSelected(null)} />
      )}
    </>
  );
}
