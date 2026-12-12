import { useDeleteEntity } from '@/lib/catalog/use-delete-entity';

import { invalidateGuitarQueries } from './query-keys';

export function useDeleteGuitar() {
  return useDeleteEntity('guitars', invalidateGuitarQueries);
}
