import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { homeSchema } from '../types/home';

export function homeQuery(moderator: boolean) {
  return queryOptions({
    queryKey: ['home', moderator],
    queryFn: async ({ signal }) =>
      (await request('home', homeSchema, { signal })).data,
  });
}
