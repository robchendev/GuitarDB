import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';

import { verificationSchema } from '../types/verifications';

export function getPublicVerificationsQueryOptions(
  userId: number,
  params: PageParams,
) {
  return queryOptions({
    queryKey: ['public-verifications', userId, params] as const,
    queryFn: ({ signal }) =>
      requestPage(
        `verifications/users/${userId}?page=${params.page}&pageSize=${params.pageSize}`,
        verificationSchema,
        params,
        signal,
      ),
  });
}
