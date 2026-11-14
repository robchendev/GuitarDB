import { queryOptions } from '@tanstack/react-query';

import { requestPage, retainPageData } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';

import { memberSchema } from '../types/user';

export function getUsersQueryOptions(params: PageParams, username: string) {
  const queryKey = ['users', 'list', params, username] as const;
  return queryOptions({
    queryKey,
    enabled: username.length <= 20,
    queryFn: ({ signal }) =>
      requestPage(
        `users/?page=${params.page}&pageSize=${params.pageSize}&username=${encodeURIComponent(username)}`,
        memberSchema,
        params,
        signal,
      ),
    placeholderData: (data, previousQuery) =>
      retainPageData(data, previousQuery?.queryKey, queryKey),
  });
}
