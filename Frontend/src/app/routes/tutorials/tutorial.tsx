import { EntityDetails } from '@/components/entities/entity-details';
import { DeleteEntityAction } from '@/components/entities/delete-entity-action';
import { useDeleteTutorial } from '@/features/tutorials/api/delete-tutorial';
import { tutorialDefinition } from '@/features/tutorials/components/tutorial-definition';
import { TutorialLike } from '@/features/tutorials/components/tutorial-like';
import styles from '@/features/tutorials/components/tutorial-detail.module.css';

export default function TutorialRoute() {
  return (
    <div className={styles.detail}>
      <EntityDetails
        entity={tutorialDefinition}
        action={(tutorial) => (
          <>
            <TutorialLike tutorial={tutorial} />
            <DeleteEntityAction
              key={tutorial.id}
              entity={tutorialDefinition}
              record={tutorial}
              useDelete={useDeleteTutorial}
            />
          </>
        )}
      />
    </div>
  );
}
