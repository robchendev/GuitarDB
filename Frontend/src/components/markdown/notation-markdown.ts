import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

import { parseNotationFence } from './notation-options';

export function tutorialNotation(body: string) {
  const blocks: (NonNullable<ReturnType<typeof parseNotationFence>> & {
    blockStart: number;
    blockEnd: number;
  })[] = [];
  let invalid = false;
  const visit = (node: Nodes) => {
    if (node.type === 'code' && node.lang?.toLowerCase() === 'tab') {
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      const notation =
        start === undefined || end === undefined || node.meta
          ? null
          : parseNotationFence(body.slice(start, end));
      if (notation && start !== undefined && end !== undefined) {
        blocks.push({
          ...notation,
          blockStart: start,
          blockEnd: end,
        });
      } else invalid = true;
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(fromMarkdown(body));
  return {
    blocks,
    proseLength:
      body.length -
      blocks.reduce(
        (total, block) => total + block.blockEnd - block.blockStart,
        0,
      ),
    error: invalid
      ? 'The Tab block is invalid.'
      : blocks.length > 20
        ? 'A tutorial can contain at most 20 notation blocks.'
        : blocks.reduce((total, block) => total + block.source.length, 0) >
            100_000
          ? 'Notation source exceeds 100000 characters.'
          : null,
  };
}

export const maxTutorialBodyLength = 120_000;
