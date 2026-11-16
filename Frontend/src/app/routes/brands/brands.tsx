import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandDirectoryRoute() {
  return <EntityDirectoryPage entity={brandDefinition} />;
}
