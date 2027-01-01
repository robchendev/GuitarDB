import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { homeSchema } from '../types/home';

const HOME_STALE_TIME_MS = 30_000;

export function homeQuery(moderator: boolean) {
  return queryOptions({
    queryKey: ['home', moderator],
    staleTime: HOME_STALE_TIME_MS,
    queryFn: async ({ signal }) =>
      (await request('home', homeSchema, { signal })).data,
  });
}
