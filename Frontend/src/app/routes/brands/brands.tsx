import { SearchDirectoryPage } from '@/app/search-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandDirectoryRoute() {
  return (
    <SearchDirectoryPage
      entity={brandDefinition}
      context={filterContexts.brands}
      contexts={filterContexts}
    />
  );
}
