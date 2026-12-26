import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  tunerMachineHeadRevisionSchema,
  type TunerMachineHeadRevision,
} from '../types/tuner-machine-head';

export function getTunerMachineHeadRevisionQueryOptions(id: number | null) {
  return queryOptions<TunerMachineHeadRevision>({
    queryKey: ['tuner-machine-heads', 'revision', id] as const,
    enabled: id !== null,
    queryFn: async ({ signal }) =>
      (
        await request(
          `tuner-machine-heads/revisions/${id}`,
          tunerMachineHeadRevisionSchema,
          { signal },
        )
      ).data,
  });
}
