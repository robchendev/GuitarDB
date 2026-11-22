import { queryClient } from '@/lib/react-query';
import type { DirectorySearchParams } from '@/types/catalog-filters';

export const brandKeys = {
  all: ['brands'] as const,
  list: (params: DirectorySearchParams) => ['brands', 'list', params] as const,
  detail: (id: number) => ['brands', 'detail', id] as const,
};

export function invalidateBrandQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: brandKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
  ]);
}
