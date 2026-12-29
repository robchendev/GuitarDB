import { SearchDirectoryPage } from '@/app/search-directory';
import { searchFilters } from '@/app/config/search-filters';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandDirectoryRoute() {
  return (
    <SearchDirectoryPage
      entity={brandDefinition}
      filterConfig={searchFilters.brands}
    />
  );
}
