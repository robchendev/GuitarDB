import { useDeleteEntity } from '@/lib/entities/use-delete-entity';
import { queryClient } from '@/lib/react-query';

export function useDeleteStringSet(onDeleted: () => void) {
  return useDeleteEntity(
    'string-sets',
    () =>
      Promise.all(
        ['string-sets', 'guitars', 'revisions'].map((resource) =>
          queryClient.invalidateQueries({ queryKey: [resource] }),
        ),
      ),
    onDeleted,
  );
}
