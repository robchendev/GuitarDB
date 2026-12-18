import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

import { parseNotationFence } from './notation-options';
import type { NotationDiagnostic } from './notation-import';

export function markdownSourceRange(body: string, position: Nodes['position']) {
  const start = position?.start.offset;
  const end = position?.end.offset;
  // Unified omits one leading BOM from its source coordinates.
  const offset = body.startsWith('\uFEFF') ? 1 : 0;
  return start === undefined || end === undefined
    ? null
    : { start: start + offset, end: end + offset };
}

export function tutorialNotation(body: string) {
  let blockCount = 0;
  let sourceLength = 0;
  let proseLength = body.length;
  let invalid = false;
  const sources: { source: string; start: number }[] = [];
  const visit = (node: Nodes) => {
    if (node.type === 'code' && node.lang?.toLowerCase() === 'tab') {
      const range = markdownSourceRange(body, node.position);
      const notation =
        !range || node.meta
          ? null
          : parseNotationFence(body.slice(range.start, range.end));
      if (notation && range) {
        const { start, end } = range;
        blockCount++;
        sourceLength += notation.source.length;
        const raw = body.slice(start, end);
        const closing = /\r?\n```$/.exec(raw);
        if (closing)
          sources.push({
            source: notation.source,
            start: start + closing.index - notation.source.length,
          });
        proseLength -= end - start;
      } else invalid = true;
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(fromMarkdown(body));
  return {
    sources,
    proseLength,
    error:
      blockCount > 20
        ? 'A tutorial can contain at most 20 notation blocks.'
        : sourceLength > 10_000
          ? 'Notation source exceeds 10000 characters.'
          : invalid
            ? 'Invalid tab'
            : null,
  };
}

export const maxTutorialBodyLength = 120_000;

export const invalidNotationMessage = 'Invalid alphaTex (see help TODO)';

export async function inspectTutorialNotation(
  notation: ReturnType<typeof tutorialNotation>,
) {
  const diagnostics: NotationDiagnostic[] = [];
  if (
    (notation.error && notation.error !== 'Invalid tab') ||
    !notation.sources.length
  )
    return { error: notation.error, diagnostics };
  let error: string | null = notation.error;
  try {
    const { parseNotationSource, NotationParseError } = await import(
      './notation-import'
    );
    for (const block of notation.sources) {
      try {
        await parseNotationSource(block.source);
      } catch (failure) {
        error = 'Invalid tab';
        if (failure instanceof NotationParseError)
          diagnostics.push(
            ...failure.diagnostics.map((diagnostic) => ({
              ...diagnostic,
              start: block.start + diagnostic.start,
              end: block.start + diagnostic.end,
            })),
          );
      }
    }
  } catch {
    error = 'Invalid tab';
  }
  return { error, diagnostics };
}
