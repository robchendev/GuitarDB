import { EntityRevision } from '@/components/entities/entity-revision';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';

export default function GuitarRevisionPageRoute() {
  return <EntityRevision entity={guitarDefinition} />;
}
