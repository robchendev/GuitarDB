import type { MaterialResource } from '@/features/materials/types/material';
import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { materialDefinitions } from '@/features/materials/components/material-definition';

export default function MaterialsRoute({
  resource,
}: {
  resource: MaterialResource;
}) {
  return <EntityDirectoryPage entity={materialDefinitions[resource]} />;
}
