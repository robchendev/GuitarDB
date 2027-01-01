import { useDeleteEntity } from '@/lib/entities/use-delete-entity';

import { invalidateBrandQueries } from './query-keys';

export function useDeleteBrand(onDeleted: () => void) {
  return useDeleteEntity('brands', invalidateBrandQueries, onDeleted);
}
