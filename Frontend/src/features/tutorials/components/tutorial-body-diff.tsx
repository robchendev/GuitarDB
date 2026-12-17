import type { Change } from 'diff';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import diffStyles from '@/components/entities/entity-revision.module.css';
import { notationReferences } from '@/components/markdown/notation-references';

import type { TutorialRevision } from '../types/tutorial';

import styles from './tutorial-body-diff.module.css';

export function TutorialBodyDiff({
  revision,
  changes,
  newer,
}: {
  revision: TutorialRevision;
  changes: Change[];
  newer: boolean;
}) {
  let offset = 0;
  const parts: { start: number; end: number; changed: boolean }[] = [];
  for (const part of changes) {
    if (newer ? part.removed : part.added) continue;
    const start = offset;
    offset += part.value.length;
    parts.push({
      start,
      end: offset,
      changed: Boolean(newer ? part.added : part.removed),
    });
  }
  const text = (start: number, end: number) =>
    parts
      .filter((part) => part.start < end && part.end > start)
      .map((part) => {
        const from = Math.max(start, part.start);
        return (
          <span
            key={from}
            className={
              part.changed
                ? newer
                  ? diffStyles.added
                  : diffStyles.removed
                : undefined
            }
          >
            {revision.body.slice(from, Math.min(end, part.end))}
          </span>
        );
      });
  const content: ReactNode[] = [];
  let start = 0;
  const references =
    revision.tutorialId === null ? [] : notationReferences(revision.body);
  for (const [index, reference] of references.entries()) {
    content.push(
      <span key={`text-${start}`}>{text(start, reference.idStart)}</span>,
      <Link
        key={`tab-${reference.idStart}`}
        to={`/tutorials/${revision.tutorialId}/revisions/${revision.id}/notation/${reference.id}/${index + 1}`}
      >
        {text(reference.idStart, reference.idEnd)}
      </Link>,
    );
    start = reference.idEnd;
  }
  content.push(
    <span key={`text-${start}`}>{text(start, revision.body.length)}</span>,
  );
  return <pre className={styles.source}>{content}</pre>;
}
