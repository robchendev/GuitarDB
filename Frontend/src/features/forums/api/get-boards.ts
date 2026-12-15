import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { boardSchema } from '../types/discussion';

export const boardsQuery = queryOptions({
  queryKey: ['forum-boards'],
  queryFn: async ({ signal }) =>
    (await request('forums/boards', boardSchema.array(), { signal })).data,
});
