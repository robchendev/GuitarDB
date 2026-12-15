import { EntityHistory } from '@/components/entities/entity-history';
import { materialDefinition } from '@/features/materials/components/material-definition';

export default function MaterialHistoryRoute() {
  return <EntityHistory entity={materialDefinition} />;
}
