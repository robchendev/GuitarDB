import { useId, useState } from 'react';

import actions from '@/components/ui/actions.module.css';
import tabs from '@/components/ui/tabs.module.css';

import { MarkdownBody } from './markdown-body';
import { useNotationSource, type SourceHighlight } from './use-notation-source';
import styles from './markdown-viewer.module.css';

export function MarkdownViewer({
  body,
  highlights,
}: {
  body: string;
  highlights?: readonly SourceHighlight[];
}) {
  const id = useId();
  const [preview, setPreview] = useState(false);
  const { tokens } = useNotationSource(body, [], highlights);
  return (
    <div className={styles.viewer}>
      <div
        className={`${tabs.tabs} ${tabs.modes}`}
        role="tablist"
        tabIndex={-1}
        aria-label="Body (markdown supported)"
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
            return;
          event.preventDefault();
          const next =
            event.key === 'Home'
              ? false
              : event.key === 'End'
                ? true
                : !preview;
          setPreview(next);
          event.currentTarget
            .querySelectorAll<HTMLButtonElement>('[role="tab"]')
            .item(Number(next))
            ?.focus();
        }}
      >
        {(['Markdown', 'Preview'] as const).map((mode, index) => (
          <button
            key={mode}
            id={`${id}-tab-${index}`}
            type="button"
            role="tab"
            className={actions.secondary}
            aria-selected={preview === Boolean(index)}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={preview === Boolean(index) ? 0 : -1}
            onClick={() => setPreview(Boolean(index))}
          >
            {mode}
          </button>
        ))}
      </div>
      <div
        id={`${id}-panel-0`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-0`}
        hidden={preview}
        tabIndex={0}
      >
        <pre className={styles.source}>{tokens}</pre>
      </div>
      <div
        id={`${id}-panel-1`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-1`}
        hidden={!preview}
        tabIndex={0}
      >
        {preview && <MarkdownBody body={body} />}
      </div>
    </div>
  );
}
