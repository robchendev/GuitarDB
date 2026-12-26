import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  tunerMachineHeadDiffSchema,
  type TunerMachineHeadDiff,
} from '../types/tuner-machine-head';

export function getTunerMachineHeadDiffQueryOptions(
  entityId: number | null,
  first: number | null,
  second: number | null,
) {
  return queryOptions<TunerMachineHeadDiff>({
    queryKey: ['tuner-machine-heads', 'diff', entityId, first, second] as const,
    enabled: entityId !== null && first !== null && second !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `tuner-machine-heads/${entityId}/revisions/diff?revisionId1=${first}&revisionId2=${second}`,
          tunerMachineHeadDiffSchema,
          { signal },
        )
      ).data,
  });
}
