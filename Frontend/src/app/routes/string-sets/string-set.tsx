import { EntityDetails } from '@/components/entities/entity-details';
import { DeleteEntityAction } from '@/components/entities/delete-entity-action';
import { useDeleteStringSet } from '@/features/string-sets/api/delete-string-set';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';

export default function StringSetRoute() {
  return (
    <EntityDetails
      entity={stringSetDefinition}
      editingAction={(stringSet) => (
        <DeleteEntityAction
          key={stringSet.id}
          entity={stringSetDefinition}
          record={stringSet}
          useDelete={useDeleteStringSet}
        />
      )}
    />
  );
}
