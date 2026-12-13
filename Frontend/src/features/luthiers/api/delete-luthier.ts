import { useDeleteEntity } from '@/lib/entities/use-delete-entity';

import { invalidateLuthierQueries } from './query-keys';

export function useDeleteLuthier() {
  return useDeleteEntity('luthiers', invalidateLuthierQueries);
}
