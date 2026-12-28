import { SearchDirectoryPage } from '@/app/search-directory';
import { searchFilters } from '@/app/config/search-filters';
import { pickupDefinition } from '@/features/pickups/components/pickup-definition';

export default function PickupsRoute() {
  return (
    <SearchDirectoryPage
      entity={pickupDefinition}
      filterConfig={searchFilters.pickups}
    />
  );
}
