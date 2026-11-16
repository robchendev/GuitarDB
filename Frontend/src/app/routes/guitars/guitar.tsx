import { EntityDetails } from '@/components/entities/entity-details';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';

export default function GuitarDetailsRoute() {
  return <EntityDetails entity={guitarDefinition} />;
}
