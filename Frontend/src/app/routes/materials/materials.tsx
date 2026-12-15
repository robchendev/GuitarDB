import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { materialDefinition } from '@/features/materials/components/material-definition';

export default function MaterialsRoute() {
  return <EntityDirectoryPage entity={materialDefinition} />;
}
