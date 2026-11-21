import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';

import { adminUserSchema } from '../types/roles';

export function getUsersWithRolesQueryOptions(
  params: PageParams,
  username: string,
  role: string,
) {
  return queryOptions({
    queryKey: ['admin', 'users', params, username, role] as const,
    enabled: username.length <= 20,
    queryFn: ({ signal }) =>
      requestPage(
        `admin/users-with-roles?page=${params.page}&pageSize=${params.pageSize}&username=${encodeURIComponent(username)}&role=${encodeURIComponent(role)}`,
        adminUserSchema,
        params,
        signal,
      ),
  });
}
