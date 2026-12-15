import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import { queryClient } from '@/lib/react-query';

export async function invalidateMaterialReferences() {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: getSpecificationOptionsQueryOptions().queryKey,
    }),
    queryClient.invalidateQueries({ queryKey: ['guitars'] }),
  ]);
}

export async function invalidateMaterialQueries() {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['materials'] }),
    queryClient.invalidateQueries({ queryKey: ['revisions'] }),
    invalidateMaterialReferences(),
  ]);
}
