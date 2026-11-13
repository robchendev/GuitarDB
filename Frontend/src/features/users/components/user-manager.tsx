import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { usePagination } from '@/hooks/use-pagination';

import { getUsersWithRolesQueryOptions } from '../api/get-users-with-roles';
import type { AdminUser } from '../types/roles';

import { RoleDialog } from './role-dialog';
import { UserManagerView } from './user-manager-view';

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
      <UserManagerView
        members={result.data?.items}
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
        onPageSize={pagination.setPageSize}
        onSelect={setSelected}
        search={
          <DirectorySearch
            key={location.search}
            label="Username"
            initial={username}
            maxLength={20}
            onSearch={(value) => pagination.setFilter('u', value)}
            variant="directory"
          />
        }
        feedback={
          <>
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
          </>
        }
      />
      {selected && (
        <RoleDialog member={selected} close={() => setSelected(null)} />
      )}
    </>
  );
}
