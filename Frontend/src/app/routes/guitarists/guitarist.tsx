import { EntityDetails } from '@/components/entities/entity-details';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';

export default function GuitaristDetailsRoute() {
  return <EntityDetails entity={guitaristDefinition} />;
}
