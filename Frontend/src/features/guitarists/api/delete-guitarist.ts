import { useDeleteEntity } from '@/lib/entities/use-delete-entity';

import { invalidateGuitaristQueries } from './query-keys';

export function useDeleteGuitarist() {
  return useDeleteEntity('guitarists', invalidateGuitaristQueries);
}
