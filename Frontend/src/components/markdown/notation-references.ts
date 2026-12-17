import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

import { notationReference } from './notation-options';

export function notationReferences(body: string) {
  const references: {
    id: string;
    options: NonNullable<ReturnType<typeof notationReference>>['options'];
    start: number;
    end: number;
    idStart: number;
    idEnd: number;
  }[] = [];
  const visit = (node: Nodes) => {
    if (node.type === 'code' && node.lang?.toLowerCase() === 'tab') {
      const reference = notationReference(node.value, node.meta ?? undefined);
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      if (reference && start !== undefined && end !== undefined) {
        const source = body.slice(start, end);
        const line = /^[\s>]*id[ \t]*:[ \t]*(\S+)[^\S\r\n]*$/m.exec(source);
        if (!line || line[1] !== reference.id)
          throw new Error('The Tab reference source position is unavailable.');
        const idStart = start + line.index + line[0].lastIndexOf(reference.id);
        references.push({
          ...reference,
          start,
          end,
          idStart,
          idEnd: idStart + reference.id.length,
        });
      }
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(fromMarkdown(body));
  return references;
}
