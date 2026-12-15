import { EntityEditor } from '@/components/entities/entity-editor';
import { materialDefinition } from '@/features/materials/components/material-definition';
import { MaterialForm } from '@/features/materials/components/material-form';

export default function CreateMaterial() {
  return (
    <EntityEditor
      entity={materialDefinition}
      form={MaterialForm}
      mode="create"
    />
  );
}
