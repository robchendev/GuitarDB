import { SearchDirectoryPage } from '@/app/search-directory';
import { searchFilters } from '@/app/config/search-filters';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristDirectoryRoute() {
  return (
    <SearchDirectoryPage
      entity={guitaristDefinition}
      filterConfig={searchFilters.guitarists}
    />
  );
}
