import { EntityDetails } from '@/components/entities/entity-details';
import { Discussion } from '@/features/forums/components/discussion';
import { tutorialDefinition } from '@/features/tutorials/components/tutorial-definition';
import { TutorialLike } from '@/features/tutorials/components/tutorial-like';
import { TutorialVisibility } from '@/features/tutorials/components/tutorial-visibility';
import styles from '@/features/tutorials/components/tutorial-detail.module.css';

export default function TutorialRoute() {
  return (
    <div className={styles.detail}>
      <EntityDetails
        entity={tutorialDefinition}
        action={(tutorial) => (
          <div className={styles.actions}>
            <TutorialLike tutorial={tutorial} />
            <TutorialVisibility tutorial={tutorial} />
          </div>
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
    </div>
  );
}
