import { EntityRevision } from '@/components/entities/entity-revision';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristRevisionPageRoute() {
  return <EntityRevision entity={guitaristDefinition} />;
}
