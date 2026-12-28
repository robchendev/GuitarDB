import { SearchDirectoryPage } from '@/app/search-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristDirectoryRoute() {
  return (
    <SearchDirectoryPage
      entity={guitaristDefinition}
      context={filterContexts.guitarists}
      contexts={filterContexts}
    />
  );
}
