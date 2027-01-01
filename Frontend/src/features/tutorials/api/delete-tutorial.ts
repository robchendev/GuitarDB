import { useQueryClient } from '@tanstack/react-query';

import { useDeleteEntity } from '@/lib/entities/use-delete-entity';

export function useDeleteTutorial(onDeleted: () => void) {
  const cache = useQueryClient();
  return useDeleteEntity(
    'tutorials',
    () =>
      Promise.all(
        ['tutorials', 'revisions'].map((resource) =>
          cache.invalidateQueries({ queryKey: [resource] }),
        ),
      ),
    onDeleted,
  );
}
