import { queryClient } from '@/lib/react-query';

import type { GuitarSearchParams } from '../types/guitar';

export const guitarKeys = {
  all: ['guitars'] as const,
  list: (params: GuitarSearchParams) => ['guitars', 'list', params] as const,
  detail: (id: number) => ['guitars', 'detail', id] as const,
};

export function invalidateGuitarQueries() {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: guitarKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
  ]);
}
