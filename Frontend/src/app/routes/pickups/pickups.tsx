import { SearchDirectoryPage } from '@/app/search-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';

export default function PickupsRoute() {
  return (
    <SearchDirectoryPage
      entity={pickupDefinition}
      context={filterContexts.pickups}
      contexts={filterContexts}
    />
  );
}
