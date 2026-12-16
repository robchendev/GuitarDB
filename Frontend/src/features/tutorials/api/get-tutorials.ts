import { useQuery } from '@tanstack/react-query';

import { directorySearchQuery } from '@/lib/entities/filter-tree';
import { requestPage, retainPageData } from '@/lib/pagination';
import type { DirectorySearchParams } from '@/types/entity-filters';

import { tutorialSchema } from '../types/tutorial';

export function useTutorials(
  params: DirectorySearchParams,
  enabled: boolean,
  retain: boolean,
  sort = 'newest',
) {
  const queryKey = ['tutorials', 'list', params, sort] as const;
  return useQuery({
    queryKey,
    enabled,
    queryFn: ({ signal }) => {
      const search = directorySearchQuery(params);
      search.set('sort', sort);
      return requestPage(`tutorials?${search}`, tutorialSchema, params, signal);
    },
    placeholderData: (data, previous) =>
      retain ? retainPageData(data, previous?.queryKey, queryKey) : undefined,
  });
}
