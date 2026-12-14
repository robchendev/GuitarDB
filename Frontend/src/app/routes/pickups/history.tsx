import { EntityHistory } from '@/components/entities/entity-history';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';

export default function PickupHistoryRoute() {
  return <EntityHistory entity={pickupDefinition} />;
}
