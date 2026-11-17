import { EntityHistory } from '@/components/entities/entity-history';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristHistoryRoute() {
  return <EntityHistory entity={guitaristDefinition} />;
}
