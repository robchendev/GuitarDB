import { queryClient } from '@/lib/react-query';
import type { PageParams } from '@/types/pagination';

export const guitaristKeys = {
  all: ['guitarists'] as const,
  list: (params: PageParams & { name: string }) =>
    ['guitarists', 'list', params] as const,
  detail: (id: number) => ['guitarists', 'detail', id] as const,
};

export function invalidateGuitaristQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: guitaristKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
  ]);
}
