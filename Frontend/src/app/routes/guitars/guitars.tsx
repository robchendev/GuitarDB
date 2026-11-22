import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';

export default function GuitarDirectoryRoute() {
  return <EntityDirectoryPage entity={guitarDefinition} />;
}
