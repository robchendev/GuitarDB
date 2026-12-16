import { EntityHistory } from '@/components/entities/entity-history';
import { tutorialDefinition } from '@/features/tutorials/components/tutorial-definition';

export default function TutorialHistoryRoute() {
  return <EntityHistory entity={tutorialDefinition} />;
}
