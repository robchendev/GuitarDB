import { SearchDirectoryPage } from '@/app/search-directory';
import { searchFilters } from '@/app/config/search-filters';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';

export default function StringSetsRoute() {
  return (
    <SearchDirectoryPage
      entity={stringSetDefinition}
      filterConfig={searchFilters.stringSets}
    />
  );
}
