import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristDirectoryRoute() {
  return <EntityDirectoryPage entity={guitaristDefinition} />;
}
