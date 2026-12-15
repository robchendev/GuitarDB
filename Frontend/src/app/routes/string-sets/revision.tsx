import { EntityRevision } from '@/components/entities/entity-revision';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';

export default function StringSetRevisionRoute() {
  return <EntityRevision entity={stringSetDefinition} />;
}
