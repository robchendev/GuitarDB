import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { discussionPageSchema } from '../types/discussion';

export function discussionQuery(
  scope: readonly unknown[],
  endpoint: string,
  page: number,
  post: number | null,
  viewerId: number | null,
  moderator: boolean,
) {
  const search = new URLSearchParams({ page: String(page) });
  if (post) search.set('post', String(post));
  return queryOptions({
    queryKey: [...scope, endpoint, page, post, viewerId, moderator],
    queryFn: async ({ signal }) =>
      (await request(`${endpoint}?${search}`, discussionPageSchema, { signal }))
        .data,
  });
}
