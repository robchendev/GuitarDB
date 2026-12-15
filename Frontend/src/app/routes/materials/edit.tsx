import type { MaterialResource } from '@/features/materials/types/material';
import { EntityEditor } from '@/components/entities/entity-editor';
import { materialDefinitions } from '@/features/materials/components/material-definition';
import {
  MaterialFormForMaterial,
  MaterialFormForConstructionGrade,
} from '@/features/materials/components/material-form';
import type { EditorMode } from '@/types/entities';

export default function EditMaterial({
  resource,
  mode,
}: {
  resource: MaterialResource;
  mode: EditorMode;
}) {
  return (
    <EntityEditor
      entity={materialDefinitions[resource]}
      form={
        resource === 'materials'
          ? MaterialFormForMaterial
          : MaterialFormForConstructionGrade
      }
      mode={mode}
    />
  );
}
