import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/entities/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/entity-filters';

import { tunerMachineHeadSchema } from '../types/tuner-machine-head';

export function useTunerMachineHeads(
  params: DirectorySearchParams,
  enabled: boolean,
  retainPreviousPage = false,
) {
  const queryKey = ['tuner-machine-heads', 'list', params] as const;
  return useQuery({
    queryKey,
    enabled,
    queryFn: ({ signal }) =>
      requestPage(
        `tuner-machine-heads?${directorySearchQuery(params)}`,
        tunerMachineHeadSchema,
        params,
        signal,
      ),
    placeholderData: (data, previousQuery) =>
      retainPreviousPage
        ? retainPageData(data, previousQuery?.queryKey, queryKey)
        : undefined,
  });
}
