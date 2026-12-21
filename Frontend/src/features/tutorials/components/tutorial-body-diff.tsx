import type { Change } from 'diff';

import diffStyles from '@/components/entities/entity-revision.module.css';
import { MarkdownViewer } from '@/components/markdown/markdown-viewer';
import type { SourceHighlight } from '@/components/markdown/use-notation-source';

export function TutorialBodyDiff({
  changes,
  newer,
}: {
  changes: Pick<Change, 'value' | 'added' | 'removed'>[];
  newer: boolean;
}) {
  let body = '';
  const highlights: SourceHighlight[] = [];
  for (const part of changes) {
    if (newer ? part.removed : part.added) continue;
    const start = body.length;
    body += part.value;
    if (newer ? part.added : part.removed)
      highlights.push({
        start,
        end: body.length,
        className: newer ? diffStyles.added : diffStyles.removed,
      });
  }
  return <MarkdownViewer body={body} highlights={highlights} />;
}
