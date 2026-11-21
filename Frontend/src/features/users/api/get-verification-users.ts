import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';

import { verificationUserSchema } from '../types/verifications';

export function getVerificationUsersQueryOptions(
  params: PageParams,
  username: string,
) {
  return queryOptions({
    queryKey: ['admin', 'verification-users', params, username] as const,
    enabled: username.length <= 20,
    queryFn: ({ signal }) =>
      requestPage(
        `admin/verifications?page=${params.page}&pageSize=${params.pageSize}&username=${encodeURIComponent(username)}`,
        verificationUserSchema,
        params,
        signal,
      ),
  });
}
