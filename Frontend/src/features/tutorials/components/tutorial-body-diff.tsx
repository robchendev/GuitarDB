import type { Change } from 'diff';

import diffStyles from '@/components/entities/entity-revision.module.css';

import styles from './tutorial-body-diff.module.css';

export function TutorialBodyDiff({
  changes,
  newer,
}: {
  changes: Pick<Change, 'value' | 'added' | 'removed'>[];
  newer: boolean;
}) {
  return (
    <pre className={styles.source}>
      {changes.map((part, index) =>
        (newer ? part.removed : part.added) ? null : (
          <span
            key={index}
            className={
              (newer ? part.added : part.removed)
                ? newer
                  ? diffStyles.added
                  : diffStyles.removed
                : undefined
            }
          >
            {part.value}
          </span>
        ),
      )}
    </pre>
  );
}
