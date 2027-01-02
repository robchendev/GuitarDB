import { EntityDetails } from '@/components/entities/entity-details';
import { DeleteEntityAction } from '@/components/entities/delete-entity-action';
import { useDeletePickup } from '@/features/pickups/api/delete-pickup';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';

export default function PickupRoute() {
  return (
    <EntityDetails
      entity={pickupDefinition}
      editingAction={(pickup) => (
        <DeleteEntityAction
          key={pickup.id}
          entity={pickupDefinition}
          record={pickup}
          useDelete={useDeletePickup}
        />
      )}
    />
  );
}
