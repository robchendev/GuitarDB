import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import type { Pagination } from '@/types/pagination';

import type { Member } from '../types/user';

export function UserDirectoryView({
  members,
  search,
  feedback,
  page,
  pageSize,
  pagination,
  loading,
  onPage,
  title = 'User Directory',
  userPath = '/users',
}: {
  members: Member[] | undefined;
  search: ReactNode;
  feedback: ReactNode;
  page: number;
  pageSize: number;
  pagination: Pagination | undefined;
  loading: boolean;
  onPage: (page: number) => void;
  title?: string | undefined;
  userPath?: string | undefined;
}) {
  return (
    <EntityDirectory
      title={title}
      search={search}
      feedback={feedback}
      page={page}
      pageSize={pageSize}
      pagination={pagination}
      loading={loading}
      onPage={onPage}
      itemCount={members?.length}
      emptyMessage="No users found for your search!"
      headings={<th scope="col">Username</th>}
    >
      {members?.map((member) => (
        <tr key={member.id}>
          <td>
            {member.username ? (
              <Link to={`${userPath}/${encodeURIComponent(member.username)}`}>
                {member.username}
              </Link>
            ) : (
              `Username unavailable (ID: ${member.id})`
            )}
          </td>
        </tr>
      ))}
    </EntityDirectory>
  );
}
