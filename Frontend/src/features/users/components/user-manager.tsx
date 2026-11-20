import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import field from '@/components/ui/form/field.module.css';
import { usePagination } from '@/hooks/use-pagination';

import { getUsersWithRolesQueryOptions } from '../api/get-users-with-roles';
import { availableRoles, type AdminUser } from '../types/roles';

import { RoleDialog } from './role-dialog';
import { UserManagerView } from './user-manager-view';
import { UserDangerMode } from './user-danger-mode';
import styles from './user-manager.module.css';

export function UserManager() {
  const pagination = usePagination();
  const username = pagination.search.get('u') ?? '';
  const role = pagination.search.get('role') ?? '';
  const roleId = useId();
  const location = useLocation();
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [danger, setDanger] = useState(false);
  const result = useQuery(
    getUsersWithRolesQueryOptions(
      { page: pagination.page, pageSize: pagination.pageSize },
      username,
      role,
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
        editingEnabled={danger}
        search={
          <>
            <DirectorySearch
              key={location.search}
              label="Username"
              initial={username}
              maxLength={20}
              onSearch={(value) => pagination.update({ u: value }, true)}
              variant="directory"
            />
            <div className={`${field.control} ${styles.roleFilter}`}>
              <label htmlFor={roleId}>Role</label>
              <select
                id={roleId}
                className={field.input}
                value={role}
                onChange={(event) =>
                  pagination.update({ role: event.target.value }, true)
                }
              >
                <option value="">All roles</option>
                {availableRoles.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </>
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
    </>
  );
}
