import { queryClient } from '@/lib/react-query';
import type { PageParams } from '@/types/pagination';

export const brandKeys = {
  all: ['brands'] as const,
  list: (params: PageParams & { name: string }) =>
    ['brands', 'list', params] as const,
  detail: (id: number) => ['brands', 'detail', id] as const,
};

export function invalidateBrandQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: brandKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
  ]);
}
