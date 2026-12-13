import { useDeleteEntity } from '@/lib/entities/use-delete-entity';

import { invalidateGuitarQueries } from './query-keys';

export function useDeleteGuitar() {
  return useDeleteEntity('guitars', invalidateGuitarQueries);
}
