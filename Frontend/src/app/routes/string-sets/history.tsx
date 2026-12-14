import { EntityHistory } from '@/components/entities/entity-history';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';

export default function StringSetHistoryRoute() {
  return <EntityHistory entity={stringSetDefinition} />;
}
