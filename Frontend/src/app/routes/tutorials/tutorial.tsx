import { EntityDetails } from '@/components/entities/entity-details';
import { Discussion } from '@/features/forums/components/discussion';
import { tutorialDefinition } from '@/features/tutorials/components/tutorial-definition';
import { TutorialLike } from '@/features/tutorials/components/tutorial-like';
import { TutorialVisibility } from '@/features/tutorials/components/tutorial-visibility';

export default function TutorialRoute() {
  return (
    <EntityDetails
      entity={tutorialDefinition}
      action={(tutorial) => (
        <>
          <TutorialLike tutorial={tutorial} />
          <TutorialVisibility tutorial={tutorial} />
        </>
      )}
    >
      {(tutorial) => (
        <Discussion
          key={tutorial.id}
          target={`tutorials/${tutorial.id}`}
          reviewScope={['tutorial-comments', tutorial.id]}
          allowFollow={false}
          plainText
          editMethod="PATCH"
        />
      )}
    </EntityDetails>
  );
}
