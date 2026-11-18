import { EntityRevision } from '@/components/entities/entity-revision';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { RevisionReview } from '@/features/moderation/components/revision-review';

export default function GuitarRevisionPageRoute() {
  return <EntityRevision entity={guitarDefinition} review={RevisionReview} />;
}
