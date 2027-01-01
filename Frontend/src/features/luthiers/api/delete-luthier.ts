import { useDeleteEntity } from '@/lib/entities/use-delete-entity';

import { invalidateLuthierQueries } from './query-keys';

export function useDeleteLuthier(onDeleted: () => void) {
  return useDeleteEntity('luthiers', invalidateLuthierQueries, onDeleted);
}
