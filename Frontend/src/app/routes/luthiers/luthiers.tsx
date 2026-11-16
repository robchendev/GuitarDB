import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierDirectoryRoute() {
  return <EntityDirectoryPage entity={luthierDefinition} />;
}
