import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandDirectoryRoute() {
  return (
    <EntityDirectoryPage
      entity={brandDefinition}
      context={filterContexts.brands}
      contexts={filterContexts}
    />
  );
}
