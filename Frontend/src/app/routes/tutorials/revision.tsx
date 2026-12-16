import { EntityRevision } from '@/components/entities/entity-revision';
import { tutorialDefinition } from '@/features/tutorials/components/tutorial-definition';

export default function TutorialRevisionRoute() {
  return <EntityRevision entity={tutorialDefinition} />;
}
