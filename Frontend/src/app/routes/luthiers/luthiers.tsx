import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierDirectoryRoute() {
  return (
    <EntityDirectoryPage
      entity={luthierDefinition}
      context={filterContexts.luthiers}
      contexts={filterContexts}
    />
  );
}
