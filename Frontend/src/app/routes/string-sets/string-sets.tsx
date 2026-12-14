import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';

export default function StringSetsRoute() {
  return <EntityDirectoryPage entity={stringSetDefinition} />;
}
