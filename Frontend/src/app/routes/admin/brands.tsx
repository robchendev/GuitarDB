import { EntityDirectoryPage } from '@/components/entities/entity-directory';
import { useDeleteBrand } from '@/features/brands/api/delete-brand';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandManagerRoute() {
  return (
    <EntityDirectoryPage
      entity={brandDefinition}
      management={{ useDelete: useDeleteBrand }}
    />
  );
}
