import type { importer } from '@coderline/alphatab';
import type { Nodes } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

import styles from './notation-source.module.css';
import type { NotationDiagnostic } from './notation-import';
import { markdownSourceRange } from './notation-markdown';

type Range = {
  start: number;
  end: number;
  kind: 'directive' | 'number' | 'string' | 'option';
};

function sourceBlocks(body: string) {
  const blocks: { start: number; content: string }[] = [];
  if (!body.includes('```tab')) return blocks;
  const visit = (node: Nodes) => {
    if (node.type === 'code' && node.lang === 'tab') {
      const range = markdownSourceRange(body, node.position);
      if (range) {
        const { start, end } = range;
        const raw = body.slice(start, end);
        const opening = /^```tab\r?\n/.exec(raw);
        if (opening) {
          const closing = /\r?\n```[ \t]*$/.exec(raw);
          blocks.push({
            start: start + opening[0].length,
            content: raw.slice(opening[0].length, closing?.index),
          });
        }
      }
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(fromMarkdown(body));
  return blocks;
}

function tokenRanges(
  blocks: ReturnType<typeof sourceBlocks>,
  language: typeof importer.alphaTex,
) {
  const ranges: Range[] = [];
  for (const block of blocks) {
    const separator = /^---\r?\n/m.exec(block.content);
    const header = block.content.slice(0, separator?.index);
    for (const match of header.matchAll(
      /^[ \t]*(wrist-thump|thumb-slap|stretch-force)(?=[ \t]*:)/gm,
    )) {
      const key = match[1];
      if (key) {
        const start = block.start + match.index + match[0].indexOf(key);
        ranges.push({ start, end: start + key.length, kind: 'option' });
      }
    }
    if (!separator) continue;
    const sourceStart = separator.index + separator[0].length;
    const source = block.content.slice(sourceStart);
    const offsets = [0];
    for (const point of source)
      offsets.push((offsets.at(-1) ?? 0) + point.length);
    const lexer = new language.AlphaTexLexer(source);
    for (let token = lexer.peekToken(); token; token = lexer.peekToken()) {
      const kind =
        token.nodeType === language.AlphaTexNodeType.Tag
          ? 'directive'
          : token.nodeType === language.AlphaTexNodeType.Number
            ? 'number'
            : token.nodeType === language.AlphaTexNodeType.String
              ? 'string'
              : null;
      const start = token.start ? offsets[token.start.offset] : undefined;
      let end = token.end ? offsets[token.end.offset] : undefined;
      if (kind && start !== undefined && end !== undefined) {
        if (kind === 'string' && /["']/.test(source[end] ?? '')) end++;
        ranges.push({
          start: block.start + sourceStart + start,
          end: block.start + sourceStart + end,
          kind,
        });
      }
      lexer.advance();
    }
  }
  return ranges;
}

function sourceSegments(
  value: string,
  ranges: Range[],
  diagnostics: readonly NotationDiagnostic[],
) {
  const errors = diagnostics
    .filter(
      (error) =>
        error.start >= 0 &&
        error.end <= value.length &&
        error.start < error.end,
    )
    .sort((left, right) => left.start - right.start);
  const merged: { start: number; end: number }[] = [];
  for (const error of errors) {
    const previous = merged.at(-1);
    if (previous && error.start <= previous.end)
      previous.end = Math.max(previous.end, error.end);
    else merged.push({ start: error.start, end: error.end });
  }
  const points = [
    ...new Set([
      0,
      value.length,
      ...ranges.flatMap((range) => [range.start, range.end]),
      ...merged.flatMap((error) => [error.start, error.end]),
    ]),
  ].sort((left, right) => left - right);
  const segments = [];
  let token = 0;
  let error = 0;
  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1] ?? 0;
    const end = points[index] ?? value.length;
    while (ranges[token] && (ranges[token]?.end ?? 0) <= start) token++;
    while (merged[error] && (merged[error]?.end ?? 0) <= start) error++;
    const kind =
      (ranges[token]?.start ?? Infinity) <= start
        ? ranges[token]?.kind
        : undefined;
    const invalid = (merged[error]?.start ?? Infinity) <= start;
    segments.push({ start, end, kind, invalid });
  }
  return segments;
}

export function NotationSource({
  value,
  textarea,
  children,
  diagnostics,
}: {
  value: string;
  textarea: RefObject<HTMLTextAreaElement | null>;
  children: ReactNode;
  diagnostics: readonly NotationDiagnostic[];
}) {
  const layer = useRef<HTMLPreElement>(null);
  const [language, setLanguage] = useState<typeof importer.alphaTex | null>(
    null,
  );
  const blocks = useMemo(() => sourceBlocks(value), [value]);
  const hasBlocks = blocks.length > 0;
  useEffect(() => {
    if (!hasBlocks || language) return;
    let active = true;
    void import('@coderline/alphatab').then(
      ({ importer }) => {
        if (active) setLanguage(importer.alphaTex);
      },
      (error: unknown) =>
        console.error(
          'Notation highlighting could not be loaded.',
          error instanceof Error ? error.name : 'Error',
        ),
    );
    return () => {
      active = false;
    };
  }, [hasBlocks, language]);
  const ranges = useMemo(
    () => (language ? tokenRanges(blocks, language) : []),
    [blocks, language],
  );
  const highlighted = hasBlocks && language !== null;
  useLayoutEffect(() => {
    const input = textarea.current;
    const output = layer.current;
    if (!input || !output || !highlighted) return;
    const sync = () => {
      const style = getComputedStyle(input);
      output.style.width = `${
        input.clientWidth +
        parseFloat(style.borderLeftWidth) +
        parseFloat(style.borderRightWidth)
      }px`;
      output.style.height = `${
        input.clientHeight +
        parseFloat(style.borderTopWidth) +
        parseFloat(style.borderBottomWidth)
      }px`;
      output.scrollTop = input.scrollTop;
      output.scrollLeft = input.scrollLeft;
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(input);
    input.addEventListener('scroll', sync, { passive: true });
    return () => {
      observer.disconnect();
      input.removeEventListener('scroll', sync);
    };
  }, [textarea, highlighted, value]);
  const tokens = sourceSegments(value, ranges, diagnostics).map((range) => {
    if (!range.kind && !range.invalid)
      return value.slice(range.start, range.end);
    return (
      <span
        key={range.start}
        className={[
          range.kind ? styles[range.kind] : '',
          range.invalid ? styles.invalid : '',
        ].join(' ')}
      >
        {value.slice(range.start, range.end)}
      </span>
    );
  });
  return (
    <div className={styles.source} data-highlighted={highlighted}>
      <pre className={styles.layer} ref={layer} aria-hidden="true">
        {tokens}
        {value.endsWith('\n') ? '\u200b' : ''}
      </pre>
      {children}
    </div>
  );
}
