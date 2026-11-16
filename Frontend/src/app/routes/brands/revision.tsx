import { EntityRevision } from '@/components/entities/entity-revision';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandRevisionPageRoute() {
  return <EntityRevision entity={brandDefinition} />;
}
