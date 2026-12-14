import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';

export default function PickupsRoute() {
  return <EntityDirectoryPage entity={pickupDefinition} />;
}
