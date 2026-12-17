import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

import { parseNotationFence } from './notation-options';

export function tutorialNotation(body: string) {
  let blockCount = 0;
  let sourceLength = 0;
  let proseLength = body.length;
  let invalid = false;
  const sources: string[] = [];
  const visit = (node: Nodes) => {
    if (node.type === 'code' && node.lang?.toLowerCase() === 'tab') {
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      const notation =
        start === undefined || end === undefined || node.meta
          ? null
          : parseNotationFence(body.slice(start, end));
      if (notation && start !== undefined && end !== undefined) {
        blockCount++;
        sourceLength += notation.source.length;
        sources.push(notation.source);
        proseLength -= end - start;
      } else invalid = true;
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(fromMarkdown(body));
  return {
    sources,
    proseLength,
    error: invalid
      ? 'Invalid tab'
      : blockCount > 20
        ? 'A tutorial can contain at most 20 notation blocks.'
        : sourceLength > 100_000
          ? 'Notation source exceeds 100000 characters.'
          : null,
  };
}

export const maxTutorialBodyLength = 120_000;

export async function validateTutorialNotation(body: string) {
  const notation = tutorialNotation(body);
  if (notation.error || !notation.sources.length) return notation.error;
  try {
    const { parseNotationSource } = await import('./notation-import');
    for (const source of notation.sources) await parseNotationSource(source);
    return null;
  } catch {
    return 'Invalid tab';
  }
}
