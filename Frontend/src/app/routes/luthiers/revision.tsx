import { EntityRevision } from '@/components/entities/entity-revision';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierRevisionPageRoute() {
  return <EntityRevision entity={luthierDefinition} />;
}
