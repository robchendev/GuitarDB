import { EntityRevision } from '@/components/entities/entity-revision';
import { materialDefinition } from '@/features/materials/components/material-definition';

export default function MaterialRevisionRoute() {
  return <EntityRevision entity={materialDefinition} />;
}
