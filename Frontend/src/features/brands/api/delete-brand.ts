import { useDeleteEntity } from '@/lib/catalog/use-delete-entity';

import { invalidateBrandQueries } from './query-keys';

export function useDeleteBrand() {
  return useDeleteEntity('brands', invalidateBrandQueries);
}
