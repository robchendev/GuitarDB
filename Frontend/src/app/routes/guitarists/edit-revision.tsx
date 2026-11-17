import { EntityEditor } from '@/components/entities/entity-editor';
import { guitaristDefinition } from '@/features/guitarists/components/guitarist-definition';
import { GuitaristForm } from '@/features/guitarists/components/guitarist-form';

export default function EditGuitaristRevision() {
  return (
    <EntityEditor
      entity={guitaristDefinition}
      form={GuitaristForm}
      mode="revision"
    />
  );
}
