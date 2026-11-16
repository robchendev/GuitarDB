import { EntityDetails } from '@/components/entities/entity-details';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';

export default function LuthierDetailsRoute() {
  return <EntityDetails entity={luthierDefinition} />;
}
