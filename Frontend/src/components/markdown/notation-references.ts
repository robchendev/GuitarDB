import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

import { notationReference } from './notation-options';

export function notationReferences(body: string) {
  const references: {
    id: string;
    options: NonNullable<ReturnType<typeof notationReference>>['options'];
    start: number;
    end: number;
  }[] = [];
  const visit = (node: Nodes) => {
    if (node.type === 'code' && node.lang?.toLowerCase() === 'tab') {
      const reference = notationReference(node.value, node.meta ?? undefined);
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      if (reference && start !== undefined && end !== undefined)
        references.push({ ...reference, start, end });
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(fromMarkdown(body));
  return references;
}
