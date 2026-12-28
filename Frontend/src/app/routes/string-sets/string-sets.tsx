import { SearchDirectoryPage } from '@/app/search-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';

export default function StringSetsRoute() {
  return (
    <SearchDirectoryPage
      entity={stringSetDefinition}
      context={filterContexts.stringSets}
      contexts={filterContexts}
    />
  );
}
