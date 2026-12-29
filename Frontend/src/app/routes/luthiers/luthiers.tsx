import { SearchDirectoryPage } from '@/app/search-directory';
import { searchFilters } from '@/app/config/search-filters';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierDirectoryRoute() {
  return (
    <SearchDirectoryPage
      entity={luthierDefinition}
      filterConfig={searchFilters.luthiers}
    />
  );
}
