import { EntityHistory } from '@/components/entities/entity-history';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandHistoryRoute() {
  return <EntityHistory entity={brandDefinition} />;
}
