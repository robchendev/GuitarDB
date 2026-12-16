import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  tutorialRevisionSchema,
  type TutorialRevision,
} from '../types/tutorial';

export function getTutorialRevisionQueryOptions(id: number | null) {
  return queryOptions<TutorialRevision>({
    queryKey: ['tutorials', 'revision', id],
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(`tutorials/revisions/${id}`, tutorialRevisionSchema, {
          signal,
        })
      ).data,
  });
}
