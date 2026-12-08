import { queryClient } from '@/lib/react-query';
import type { DirectorySearchParams } from '@/types/catalog-filters';

export const luthierKeys = {
  all: ['luthiers'] as const,
  list: (params: DirectorySearchParams) =>
    ['luthiers', 'list', params] as const,
  detail: (id: number) => ['luthiers', 'detail', id] as const,
};

export function invalidateLuthierQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: luthierKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
  ]);
}
