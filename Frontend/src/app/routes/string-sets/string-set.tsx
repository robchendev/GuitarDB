import { EntityDetails } from '@/components/entities/entity-details';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';

export default function StringSetRoute() {
  return <EntityDetails entity={stringSetDefinition} />;
}
