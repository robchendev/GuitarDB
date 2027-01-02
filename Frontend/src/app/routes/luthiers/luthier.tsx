import { EntityDetails } from '@/components/entities/entity-details';
import { DeleteEntityAction } from '@/components/entities/delete-entity-action';
import { useDeleteLuthier } from '@/features/luthiers/api/delete-luthier';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierDetailsRoute() {
  return (
    <EntityDetails
      entity={luthierDefinition}
      editingAction={(luthier) => (
        <DeleteEntityAction
          key={luthier.id}
          entity={luthierDefinition}
          record={luthier}
          useDelete={useDeleteLuthier}
        />
      )}
    />
  );
}
