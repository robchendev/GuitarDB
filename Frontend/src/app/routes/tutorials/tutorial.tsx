import { EntityDetails } from '@/components/entities/entity-details';
import { Discussion } from '@/features/forums/components/discussion';
import { tutorialDefinition } from '@/features/tutorials/components/tutorial-definition';
import { TutorialLike } from '@/features/tutorials/components/tutorial-like';
import styles from '@/features/tutorials/components/tutorial-detail.module.css';

export default function TutorialRoute() {
  return (
    <div className={styles.detail}>
      <EntityDetails
        entity={tutorialDefinition}
        action={(tutorial) => <TutorialLike tutorial={tutorial} />}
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
