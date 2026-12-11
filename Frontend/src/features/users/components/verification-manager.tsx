import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDirectory } from '@/components/ui/directory/entity-directory';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { usePagination } from '@/hooks/use-pagination';

import { getUsersQueryOptions } from '../api/get-users';
import { getVerificationUsersQueryOptions } from '../api/get-verification-users';

import { VerificationRequests } from './verification-requests';

export function VerificationManager() {
  const pagination = usePagination();
  const username = pagination.search.get('u') ?? '';
  const location = useLocation();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState<string | null>(null);
  const users = useQuery({
    ...getUsersQueryOptions({ page: 1, pageSize: 20 }, search ?? ''),
    enabled: adding && search !== null && search.length <= 20,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const result = useQuery(
    getVerificationUsersQueryOptions(
      { page: pagination.page, pageSize: pagination.pageSize },
      username,
    ),
  );
  return (
    <>
      <EntityDirectory
        title="Verification Manager"
        action={
          <button type="button" onClick={() => setAdding(true)}>
            Add User Verification
          </button>
        }
        page={pagination.page}
        pageSize={pagination.pageSize}
        pagination={result.isError ? undefined : result.data?.pagination}
        loading={result.isFetching}
        onPage={pagination.setPage}
        itemCount={result.isError ? undefined : result.data?.items.length}
        emptyMessage="No users with verifications found."
        search={
          <>
            {adding && (
              <EntityLookup
                label="User"
                plural="users"
                placeholder="Search username..."
                maxSearchLength={20}
                focusOnMount
                selected={null}
                query={search}
                results={users.data?.items.flatMap((user) =>
                  user.username ? [{ id: user.id, name: user.username }] : [],
                )}
                pending={users.isFetching}
                error={users.error}
                onSearch={(value) => {
                  if (value === search) void users.refetch();
                  else setSearch(value);
                }}
                onSelect={(user) => {
                  if (user)
                    void navigate(
                      `/admin/verifications/${encodeURIComponent(user.name)}`,
                    );
                }}
              />
            )}
            <DirectorySearch
              key={location.search}
              label="Username"
              initial={username}
              maxLength={20}
              variant="directory"
              onSearch={(value) => pagination.setFilter('u', value)}
            />
          </>
        }
        feedback={
          <>
            {username.length > 20 && (
              <ErrorPanel
                error={new Error('Usernames are at most 20 characters long.')}
              />
            )}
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
        headings={
          <>
            <th scope="col">Username</th>
            <th scope="col">Direct Verifications</th>
            <th scope="col">Extended Verifications</th>
          </>
        }
      >
        {result.data?.items.map((member) => (
          <tr key={member.id}>
            <td>
              {member.username ? (
                <Link
                  to={`/admin/verifications/${encodeURIComponent(member.username)}`}
                >
                  {member.username}
                </Link>
              ) : (
                'Username unavailable'
              )}
            </td>
            <td>{member.directVerifications}</td>
            <td>{member.extendedVerifications}</td>
          </tr>
        ))}
      </EntityDirectory>
      <VerificationRequests />
    </>
  );
}
