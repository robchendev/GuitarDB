import { useDeleteEntity } from '@/lib/entities/use-delete-entity';

import { invalidateGuitarQueries } from './query-keys';

export function useDeleteGuitar(onDeleted: () => void) {
  return useDeleteEntity('guitars', invalidateGuitarQueries, onDeleted);
}
