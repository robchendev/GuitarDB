import { useDeleteEntity } from '@/lib/catalog/use-delete-entity';

import { invalidateGuitaristQueries } from './query-keys';

export function useDeleteGuitarist() {
  return useDeleteEntity('guitarists', invalidateGuitaristQueries);
}
