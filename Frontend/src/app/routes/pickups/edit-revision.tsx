import { EntityEditor } from '@/components/entities/entity-editor';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';
import { PickupForm } from '@/features/pickups/components/pickup-form';

export default function EditPickupRevision() {
  return (
    <EntityEditor entity={pickupDefinition} form={PickupForm} mode="revision" />
  );
}
