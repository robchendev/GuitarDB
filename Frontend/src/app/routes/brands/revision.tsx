import { EntityRevision } from '@/components/entities/entity-revision';
import { brandDefinition } from '@/features/brands/components/brand-definition';
import { RevisionReview } from '@/features/moderation/components/revision-review';

export default function BrandRevisionPageRoute() {
  return <EntityRevision entity={brandDefinition} review={RevisionReview} />;
}
