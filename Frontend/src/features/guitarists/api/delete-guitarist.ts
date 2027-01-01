import { useDeleteEntity } from '@/lib/entities/use-delete-entity';

import { invalidateGuitaristQueries } from './query-keys';

export function useDeleteGuitarist(onDeleted: () => void) {
  return useDeleteEntity('guitarists', invalidateGuitaristQueries, onDeleted);
}
