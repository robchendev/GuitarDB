import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

import type { NotationDiagnostic } from './notation-import';
import { useNotationSource } from './use-notation-source';
import styles from './notation-source.module.css';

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
  const { tokens, highlighted } = useNotationSource(value, diagnostics);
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
