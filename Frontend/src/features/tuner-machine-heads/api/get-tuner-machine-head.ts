import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';

import {
  tunerMachineHeadSchema,
  type TunerMachineHead,
} from '../types/tuner-machine-head';

export function getTunerMachineHeadQueryOptions(id: number) {
  return queryOptions<TunerMachineHead>({
    queryKey: ['tuner-machine-heads', 'detail', id] as const,
    queryFn: async ({ signal }) =>
      (
        await request(`tuner-machine-heads/${id}`, tunerMachineHeadSchema, {
          signal,
        })
      ).data,
  });
}
