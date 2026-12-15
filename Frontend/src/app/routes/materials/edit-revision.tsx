import type { MaterialResource } from '@/features/materials/types/material';
import { EntityEditor } from '@/components/entities/entity-editor';
import { materialDefinitions } from '@/features/materials/components/material-definition';
import {
  MaterialFormForMaterial,
  MaterialFormForConstructionGrade,
} from '@/features/materials/components/material-form';

export default function EditMaterialRevision({
  resource,
}: {
  resource: MaterialResource;
}) {
  return (
    <EntityEditor
      entity={materialDefinitions[resource]}
      form={
        resource === 'materials'
          ? MaterialFormForMaterial
          : MaterialFormForConstructionGrade
      }
      mode="revision"
    />
  );
}
