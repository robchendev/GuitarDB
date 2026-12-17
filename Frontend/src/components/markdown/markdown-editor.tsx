import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import tabs from '@/components/ui/tabs.module.css';

import { MarkdownBody } from './markdown-body';
import { uploadNotation } from './notation-api';
import { defaultNotationOptions, notationText } from './notation-options';
import styles from './markdown-editor.module.css';

type Selection = { start: number; end: number };

function moveSelection(range: Selection, before: string, after: string) {
  let start = 0;
  while (
    start < before.length &&
    start < after.length &&
    before[start] === after[start]
  )
    start++;
  let end = before.length;
  let replacementEnd = after.length;
  while (
    end > start &&
    replacementEnd > start &&
    before[end - 1] === after[replacementEnd - 1]
  ) {
    end--;
    replacementEnd--;
  }
  const delta = after.length - before.length;
  if (end <= range.start)
    return { start: range.start + delta, end: range.end + delta };
  if (start >= range.end) return range;
  return { start: replacementEnd, end: replacementEnd };
}

export function MarkdownEditor({
  value,
  onChange,
  onBlur,
  name,
  inputRef,
  error,
  maxLength,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  name: string;
  inputRef: (element: HTMLTextAreaElement | null) => void;
  error?: string | undefined;
  maxLength: number;
}) {
  const id = useId();
  const textarea = useRef<HTMLTextAreaElement | null>(null);
  const latest = useRef({ value, onChange });
  const selection = useRef<Selection | null>(null);
  const insertion = useRef<Selection | null>(null);
  const caret = useRef<number | null>(null);
  const controller = useRef<AbortController | null>(null);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => () => controller.current?.abort(), []);

  useLayoutEffect(() => {
    if (insertion.current && latest.current.value !== value)
      insertion.current = moveSelection(
        insertion.current,
        latest.current.value,
        value,
      );
    latest.current = { value, onChange };
    if (!preview && caret.current !== null && textarea.current) {
      const scroll = textarea.current.scrollTop;
      textarea.current.focus({ preventScroll: true });
      textarea.current.setSelectionRange(caret.current, caret.current);
      textarea.current.scrollTop = scroll;
      caret.current = null;
    }
  }, [value, onChange, preview]);

  function rememberSelection(element: HTMLTextAreaElement) {
    selection.current = {
      start: element.selectionStart,
      end: element.selectionEnd,
    };
  }

  async function upload(file: File) {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    insertion.current = selection.current ?? {
      start: latest.current.value.length,
      end: latest.current.value.length,
    };
    setUploading(false);
    setUploadError('');
    if (file.size === 0 || file.size > 8 * 1024 * 1024) {
      insertion.current = null;
      setUploadError('Notation files must be between 1 byte and 8 MiB.');
      return;
    }
    if (!/\.(?:gp|gp3|gp4|gp5|gpx|xml|musicxml|mxl)$/i.test(file.name)) {
      insertion.current = null;
      setUploadError('Choose a Guitar Pro or MusicXML file.');
      return;
    }
    setUploading(true);
    try {
      const score = await uploadNotation(file, current.signal);
      if (current.signal.aborted || !insertion.current) return;
      const body = latest.current.value;
      const before = body.slice(0, insertion.current.start);
      const after = body.slice(insertion.current.end);
      const prefix = before ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
      const suffix = after ? (after.startsWith('\n') ? '\n' : '\n\n') : '\n\n';
      const markdown = `${prefix}\`\`\`tab\n${notationText(score.id, defaultNotationOptions)}\n\`\`\`${suffix}`;
      insertion.current = null;
      caret.current = before.length + markdown.length;
      const next = `${before}${markdown}${after}`;
      latest.current = { ...latest.current, value: next };
      latest.current.onChange(next);
    } catch (error) {
      if (!current.signal.aborted) {
        insertion.current = null;
        setUploadError(
          error instanceof Error
            ? error.message
            : 'The notation upload failed.',
        );
      }
    } finally {
      if (!current.signal.aborted) setUploading(false);
    }
  }

  return (
    <div className={`${field.control} ${styles.editor}`}>
      <label id={`${id}-label`} htmlFor={`${id}-body`}>
        Body (markdown supported)
      </label>
      <div
        className={`${tabs.tabs} ${styles.modes}`}
        role="tablist"
        tabIndex={-1}
        aria-labelledby={`${id}-label`}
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
        {(['Editor', 'Preview'] as const).map((mode, index) => (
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
        className={styles.panel}
      >
        <textarea
          id={`${id}-body`}
          className={`${field.input} ${field.textarea}`}
          rows={12}
          maxLength={maxLength}
          required
          name={name}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            const next = event.currentTarget.value;
            if (insertion.current)
              insertion.current = moveSelection(
                insertion.current,
                latest.current.value,
                next,
              );
            latest.current = { ...latest.current, value: next };
            rememberSelection(event.currentTarget);
            onChange(next);
          }}
          onSelect={(event) => rememberSelection(event.currentTarget)}
          onBlur={(event) => {
            rememberSelection(event.currentTarget);
            onBlur();
          }}
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes('Files'))
              event.preventDefault();
          }}
          onDrop={(event) => {
            if (!event.dataTransfer.types.includes('Files')) return;
            event.preventDefault();
            rememberSelection(event.currentTarget);
            const file = event.dataTransfer.files[0];
            if (file) void upload(file);
          }}
          ref={(element) => {
            textarea.current = element;
            inputRef(element);
          }}
        />
        <label className={styles.upload}>
          Tab file (.gp, .gp3, .gp4, .gp5, .gpx, .xml, .musicxml, .mxl)
          <input
            type="file"
            accept=".gp,.gp3,.gp4,.gp5,.gpx,.xml,.musicxml,.mxl"
            disabled={uploading}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void upload(file);
            }}
          />
        </label>
      </div>
      <div
        id={`${id}-panel-1`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-1`}
        hidden={!preview}
        className={styles.panel}
      >
        {preview && <MarkdownBody body={value} />}
      </div>
      {error && (
        <p className={field.invalidFeedback} id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {uploading && <p role="status">Importing notation...</p>}
      {uploadError && <p role="alert">{uploadError}</p>}
    </div>
  );
}
