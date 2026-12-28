import { SearchDirectoryPage } from '@/app/search-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierDirectoryRoute() {
  return (
    <SearchDirectoryPage
      entity={luthierDefinition}
      context={filterContexts.luthiers}
      contexts={filterContexts}
    />
  );
}
