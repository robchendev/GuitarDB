import { EntityEditor } from '@/components/entities/entity-editor';
import { guitarDefinition } from '@/features/guitars/components/guitar-definition';
import { GuitarForm } from '@/features/guitars/components/guitar-form';

export default function CreateGuitar() {
  return (
    <EntityEditor entity={guitarDefinition} form={GuitarForm} mode="create" />
  );
}
