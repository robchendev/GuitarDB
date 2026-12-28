import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';

export default function PickupsRoute() {
  return (
    <EntityDirectoryPage
      entity={pickupDefinition}
      context={filterContexts.pickups}
      contexts={filterContexts}
    />
  );
}
