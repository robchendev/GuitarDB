import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import { tutorialDiffSchema, type TutorialDiff } from '../types/tutorial';

export function getTutorialDiffQueryOptions(
  id: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<TutorialDiff>({
    queryKey: ['tutorials', 'diff', id, first, second],
    enabled: id !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `tutorials/${id}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          tutorialDiffSchema,
          { signal },
        )
      ).data,
  });
}
