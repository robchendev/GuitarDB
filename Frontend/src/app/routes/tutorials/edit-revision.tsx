import { EntityEditor } from '@/components/entities/entity-editor';
import { tutorialDefinition } from '@/features/tutorials/components/tutorial-definition';
import { TutorialForm } from '@/features/tutorials/components/tutorial-form';

export default function EditTutorialRevisionRoute() {
  return (
    <EntityEditor
      entity={tutorialDefinition}
      form={TutorialForm}
      mode="revision"
    />
  );
}
