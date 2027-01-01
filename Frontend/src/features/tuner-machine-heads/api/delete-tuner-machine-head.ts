import { useDeleteEntity } from '@/lib/entities/use-delete-entity';
import { queryClient } from '@/lib/react-query';

export function useDeleteTunerMachineHead(onDeleted: () => void) {
  return useDeleteEntity(
    'tuner-machine-heads',
    () =>
      Promise.all(
        ['tuner-machine-heads', 'guitars', 'revisions'].map((resource) =>
          queryClient.invalidateQueries({ queryKey: [resource] }),
        ),
      ),
    onDeleted,
  );
}
