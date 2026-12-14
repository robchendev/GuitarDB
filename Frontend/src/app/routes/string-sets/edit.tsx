import { EntityEditor } from '@/components/entities/entity-editor';
import { stringSetDefinition } from '@/features/string-sets/components/string-set-definition';
import { StringSetForm } from '@/features/string-sets/components/string-set-form';

export default function EditStringSet() {
  return (
    <EntityEditor
      entity={stringSetDefinition}
      form={StringSetForm}
      mode="edit"
    />
  );
}
