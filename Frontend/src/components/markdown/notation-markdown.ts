import { fromMarkdown } from 'mdast-util-from-markdown';
import type { Nodes } from 'mdast';

import { parseNotationFence } from './notation-options';
import type { NotationDiagnostic } from './notation-import';

export function tutorialNotation(body: string) {
  let blockCount = 0;
  let sourceLength = 0;
  let proseLength = body.length;
  let invalid = false;
  const sources: { source: string; start: number }[] = [];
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
        : sourceLength > 100_000
          ? 'Notation source exceeds 100000 characters.'
          : invalid
            ? 'Invalid tab'
            : null,
  };
}

export const maxTutorialBodyLength = 120_000;

export const invalidNotationMessage = 'Invalid alphaTex (see help TODO)';

export async function inspectTutorialNotation(body: string) {
  const notation = tutorialNotation(body);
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

export async function validateTutorialNotation(body: string) {
  return (await inspectTutorialNotation(body)).error;
}
