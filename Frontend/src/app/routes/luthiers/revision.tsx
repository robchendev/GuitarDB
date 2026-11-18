import { EntityRevision } from '@/components/entities/entity-revision';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';
import { RevisionReview } from '@/features/moderation/components/revision-review';

export default function LuthierRevisionPageRoute() {
  return <EntityRevision entity={luthierDefinition} review={RevisionReview} />;
}
