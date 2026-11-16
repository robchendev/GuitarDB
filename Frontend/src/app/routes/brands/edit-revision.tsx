import { EntityEditor } from '@/components/entities/entity-editor';
import { brandDefinition } from '@/features/brands/components/brand-definition';
import { BrandForm } from '@/features/brands/components/brand-form';

export default function EditBrandRevision() {
  return (
    <EntityEditor entity={brandDefinition} form={BrandForm} mode="revision" />
  );
}
