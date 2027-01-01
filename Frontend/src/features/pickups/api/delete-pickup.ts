import { useDeleteEntity } from '@/lib/entities/use-delete-entity';
import { queryClient } from '@/lib/react-query';

export function useDeletePickup(onDeleted: () => void) {
  return useDeleteEntity(
    'pickups',
    () =>
      Promise.all(
        ['pickups', 'guitars', 'revisions'].map((resource) =>
          queryClient.invalidateQueries({ queryKey: [resource] }),
        ),
      ),
    onDeleted,
  );
}
