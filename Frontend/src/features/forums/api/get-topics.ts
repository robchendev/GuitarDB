import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { requestPage } from '@/lib/pagination';

import { listedTopicSchema, topicSchema } from '../types/discussion';

export function topicsQuery(
  board: string | null,
  page: number,
  pageSize: number,
  moderator: boolean,
) {
  const search = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (board) search.set('board', board);
  return queryOptions({
    queryKey: ['forum-topics', board, page, pageSize, moderator],
    queryFn: ({ signal }) =>
      requestPage(
        `forums/threads?${search}`,
        listedTopicSchema,
        { page, pageSize },
        signal,
      ),
  });
}

export function topicQuery(id: number, moderator: boolean) {
  return queryOptions({
    queryKey: ['forum-thread', id, moderator],
    queryFn: async ({ signal }) =>
      (await request(`forums/threads/${id}`, topicSchema, { signal })).data,
  });
}
