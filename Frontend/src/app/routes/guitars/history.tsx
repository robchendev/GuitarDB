import { EntityHistory } from '@/components/entities/entity-history';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';

export default function GuitarHistoryRoute() {
  return <EntityHistory entity={guitarDefinition} />;
}
