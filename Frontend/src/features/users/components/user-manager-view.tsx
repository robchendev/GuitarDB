import type { ReactNode } from 'react';

import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import type { Pagination } from '@/types/pagination';

import type { AdminUser } from '../types/roles';

import styles from './user-manager.module.css';

export function UserManagerView({
  members,
  search,
  feedback,
  page,
  pageSize,
  pagination,
  loading,
  onPage,
  onPageSize,
  onSelect,
  onVerifications,
  editingEnabled = false,
}: {
  members: AdminUser[] | undefined;
  search: ReactNode;
  feedback: ReactNode;
  page: number;
  pageSize: number;
  pagination: Pagination | undefined;
  loading: boolean;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  onSelect: (member: AdminUser) => void;
  onVerifications?: (member: AdminUser) => void;
  editingEnabled?: boolean;
}) {
  return (
    <EntityDirectory
      title="User Manager"
      search={search}
      feedback={feedback}
      page={page}
      pageSize={pageSize}
      pagination={pagination}
      loading={loading}
      onPage={onPage}
      onPageSize={onPageSize}
      itemCount={members?.length}
      emptyMessage="No users found for your search!"
      tableClassName={styles.table}
      headings={
        <>
          <th scope="col">ID</th>
          <th scope="col">Username</th>
          <th scope="col">Active Roles</th>
          <th scope="col">Actions</th>
        </>
      }
    >
      {members?.map((member) => (
        <tr key={member.id}>
          <td>{member.id}</td>
          <td>{member.username ?? 'Username unavailable'}</td>
          <td>{[...member.roles].sort().join(', ') || 'None'}</td>
          <td>
            <button
              type="button"
              aria-label={`Edit roles for ${member.username ?? `user ${member.id}`}`}
              disabled={!editingEnabled || member.username === null}
              onClick={() => onSelect(member)}
            >
              Edit Roles
            </button>
            {onVerifications && (
              <button
                type="button"
                disabled={!editingEnabled || member.username === null}
                aria-label={`Edit verifications for ${member.username ?? `user ${member.id}`}`}
                onClick={() => onVerifications(member)}
              >
                Verifications
              </button>
            )}
          </td>
        </tr>
      ))}
    </EntityDirectory>
  );
}
