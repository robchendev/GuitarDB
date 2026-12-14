import { EntityDetails } from '@/components/entities/entity-details';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';

export default function PickupRoute() {
  return <EntityDetails entity={pickupDefinition} />;
}
