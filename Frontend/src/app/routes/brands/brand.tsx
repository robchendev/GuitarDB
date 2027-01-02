import { EntityDetails } from '@/components/entities/entity-details';
import { DeleteEntityAction } from '@/components/entities/delete-entity-action';
import { useDeleteBrand } from '@/features/brands/api/delete-brand';
import { brandDefinition } from '@/features/brands/components/brand-definition';

export default function BrandDetailsRoute() {
  return (
    <EntityDetails
      entity={brandDefinition}
      editingAction={(brand) => (
        <DeleteEntityAction
          key={brand.id}
          entity={brandDefinition}
          record={brand}
          useDelete={useDeleteBrand}
        />
      )}
    />
  );
}
