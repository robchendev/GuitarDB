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
import { UserDangerMode } from './user-danger-mode';
import { VerificationDialog } from './verification-dialog';

export function UserManager() {
  const pagination = usePagination();
  const username = pagination.search.get('u') ?? '';
  const location = useLocation();
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [verified, setVerified] = useState<AdminUser | null>(null);
  const [danger, setDanger] = useState(false);
  const result = useQuery(
    getUsersWithRolesQueryOptions(
      { page: pagination.page, pageSize: pagination.pageSize },
      username,
    ),
  );
  return (
    <>
      <UserDangerMode
        enabled={danger}
        onChange={(enabled) => {
          setDanger(enabled);
          if (!enabled) {
            setSelected(null);
            setVerified(null);
          }
        }}
      />
      <UserManagerView
        members={result.data?.items}
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
        onPageSize={pagination.setPageSize}
        onSelect={setSelected}
        onVerifications={setVerified}
        editingEnabled={danger}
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
      {danger && selected && (
        <RoleDialog member={selected} close={() => setSelected(null)} />
      )}
      {danger && verified && (
        <VerificationDialog member={verified} close={() => setVerified(null)} />
      )}
    </>
  );
}
