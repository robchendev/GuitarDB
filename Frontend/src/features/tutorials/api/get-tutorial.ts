import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { getSession } from '@/stores/session';

import { tutorialSchema, type Tutorial } from '../types/tutorial';

export function getTutorialQueryOptions(id: number) {
  return queryOptions<Tutorial>({
    queryKey: ['tutorials', 'detail', id, getSession().user?.id ?? null],
    queryFn: async ({ signal }) =>
      (await request(`tutorials/${id}`, tutorialSchema, { signal })).data,
  });
}
