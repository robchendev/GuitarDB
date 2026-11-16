import { queryClient } from '@/lib/react-query';
import type { PageParams } from '@/types/pagination';

export const luthierKeys = {
  all: ['luthiers'] as const,
  list: (params: PageParams & { name: string }) =>
    ['luthiers', 'list', params] as const,
  detail: (id: number) => ['luthiers', 'detail', id] as const,
};

export function invalidateLuthierQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: luthierKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
  ]);
}
