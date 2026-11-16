import { EntityDetails } from '@/components/entities/entity-details';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandDetailsRoute() {
  return <EntityDetails entity={brandDefinition} />;
}
