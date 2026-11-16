import { EntityHistory } from '@/components/entities/entity-history';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierHistoryRoute() {
  return <EntityHistory entity={luthierDefinition} />;
}
