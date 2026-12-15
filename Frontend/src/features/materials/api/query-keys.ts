import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import { queryClient } from '@/lib/react-query';

import type { MaterialResource } from '../types/material';

export async function invalidateMaterialReferences() {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: getSpecificationOptionsQueryOptions().queryKey,
    }),
    queryClient.invalidateQueries({ queryKey: ['guitars'] }),
  ]);
}

export async function invalidateMaterialQueries(
  resource: MaterialResource = 'materials',
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: [resource] }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
    invalidateMaterialReferences(),
  ]);
}
