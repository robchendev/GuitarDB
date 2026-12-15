import type { MaterialResource } from '@/features/materials/types/material';
import { EntityHistory } from '@/components/entities/entity-history';
import { materialDefinitions } from '@/features/materials/components/material-definition';

export default function MaterialHistoryRoute({
  resource,
}: {
  resource: MaterialResource;
}) {
  return <EntityHistory entity={materialDefinitions[resource]} />;
}
