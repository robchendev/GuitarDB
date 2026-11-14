import { queryOptions } from '@tanstack/react-query';

import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';

import { memberSchema } from '../types/user';

export function getUsersQueryOptions(params: PageParams, username: string) {
  return queryOptions({
    queryKey: ['users', 'list', params, username] as const,
    enabled: username.length <= 20,
    queryFn: ({ signal }) =>
      requestPage(
        `users/?page=${params.page}&pageSize=${params.pageSize}&username=${encodeURIComponent(username)}`,
        memberSchema,
        params,
        signal,
      ),
    placeholderData: (data, previousQuery) => {
      const previous = previousQuery?.queryKey;
      return previous?.[0] === 'users' &&
        previous[1] === 'list' &&
        previous[2].pageSize === params.pageSize &&
        previous[3] === username
        ? data
        : undefined;
    },
  });
}
