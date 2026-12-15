import { EntityRevision } from '@/components/entities/entity-revision';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';

export default function PickupRevisionRoute() {
  return <EntityRevision entity={pickupDefinition} />;
}
