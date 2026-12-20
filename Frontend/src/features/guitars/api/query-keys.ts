import { queryClient } from '@/lib/react-query';

import type { DirectorySearchParams } from '@/types/entity-filters';

export const guitarKeys = {
  all: ['guitars'] as const,
  list: (params: DirectorySearchParams, sort = 'newest') =>
    ['guitars', 'list', params, sort] as const,
  detail: (id: number) => ['guitars', 'detail', id] as const,
};

export function invalidateGuitarQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: guitarKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
  ]);
}
