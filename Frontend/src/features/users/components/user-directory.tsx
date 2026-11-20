import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { DirectorySearch } from '@/components/ui/form/directory-search';
import { usePagination } from '@/hooks/use-pagination';

import { getUsersQueryOptions } from '../api/get-users';

import { UserDirectoryView } from './user-directory-view';

export function UserDirectory({
  title,
  userPath,
}: {
  title?: string;
  userPath?: string;
}) {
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
    <UserDirectoryView
      title={title}
      userPath={userPath}
      members={result.data?.items}
      page={pagination.page}
      pageSize={pagination.pageSize}
      pagination={result.data?.pagination}
      loading={result.isFetching}
      onPage={pagination.setPage}
      search={
        <DirectorySearch
          key={location.search}
          label="Username"
          initial={username}
          maxLength={20}
          variant="directory"
          onSearch={(value) => pagination.setFilter('u', value)}
        />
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
    />
  );
}
