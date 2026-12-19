import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

export function tutorialGlossary(body: string) {
  const document = fromMarkdown(body);
  const definitions = new Map<string, string>();
  const references = new Map<number, { term: string; definition: string }>();
  let blocks = 0;
  let error: string | null = null;
  const visit = (node: Nodes, action: (node: Nodes) => void) => {
    action(node);
    if ('children' in node)
      node.children.forEach((child) => visit(child, action));
  };
  visit(document, (node) => {
    if (node.type !== 'code' || node.lang !== 'glossary') return;
    blocks++;
    for (const line of node.value.split('\n')) {
      if (!line.trim()) continue;
      const delimiter = line.indexOf('|');
      const term = delimiter < 0 ? '' : line.slice(0, delimiter).trim();
      const definition = delimiter < 0 ? '' : line.slice(delimiter + 1).trim();
      if (!term || !definition) {
        error ??=
          'Each glossary line must contain a term and definition separated by |.';
        continue;
      }
      const previous = definitions.get(term);
      if (previous !== undefined && previous !== definition)
        error ??= `Glossary term "${term}" has conflicting definitions.`;
      else definitions.set(term, definition);
    }
  });
  if (blocks > 1) error = 'Use one glossary block per tutorial.';
  visit(document, (node) => {
    if (node.type !== 'inlineCode' || node.position?.start.offset === undefined)
      return;
    const definition = definitions.get(node.value);
    if (definition !== undefined)
      references.set(node.position.start.offset, {
        term: node.value,
        definition,
      });
  });
  return { definitions, references, error };
}
