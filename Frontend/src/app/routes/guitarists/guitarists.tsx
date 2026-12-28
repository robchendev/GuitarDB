import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristDirectoryRoute() {
  return (
    <EntityDirectoryPage
      entity={guitaristDefinition}
      context={filterContexts.guitarists}
      contexts={filterContexts}
    />
  );
}
