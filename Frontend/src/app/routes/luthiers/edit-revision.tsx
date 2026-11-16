import { EntityEditor } from '@/components/entities/entity-editor';
import { luthierDefinition } from '@/features/luthiers/components/luthier-definition';
import { LuthierForm } from '@/features/luthiers/components/luthier-form';

export default function EditLuthierRevision() {
  return (
    <EntityEditor
      entity={luthierDefinition}
      form={LuthierForm}
      mode="revision"
    />
  );
}
