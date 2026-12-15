import type { MaterialResource } from '@/features/materials/types/material';
import { EntityRevision } from '@/components/entities/entity-revision';
import { materialDefinitions } from '@/features/materials/components/material-definition';

export default function MaterialRevisionRoute({
  resource,
}: {
  resource: MaterialResource;
}) {
  return <EntityRevision entity={materialDefinitions[resource]} />;
}
