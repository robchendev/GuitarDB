import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { filterContexts } from '@/app/config/filter-contexts';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';

export default function StringSetsRoute() {
  return (
    <EntityDirectoryPage
      entity={stringSetDefinition}
      context={filterContexts.stringSets}
      contexts={filterContexts}
    />
  );
}
