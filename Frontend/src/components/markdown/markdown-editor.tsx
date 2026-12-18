import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import tabs from '@/components/ui/tabs.module.css';

import { MarkdownBody } from './markdown-body';
import { importNotation, type NotationDiagnostic } from './notation-import';
import { tutorialNotation } from './notation-markdown';
import { NotationSource } from './notation-source';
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
  onImportingChange,
  disabled = false,
  diagnostics = [],
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  name: string;
  inputRef: (element: Pick<HTMLTextAreaElement, 'focus'> | null) => void;
  error: string | undefined;
  maxLength: number;
  onImportingChange?: (importing: boolean) => void;
  disabled?: boolean;
  diagnostics?: readonly NotationDiagnostic[];
}) {
  const id = useId();
  const textarea = useRef<HTMLTextAreaElement | null>(null);
  const latest = useRef('');
  const selection = useRef<Selection | null>(null);
  const insertion = useRef<Selection | null>(null);
  const controller = useRef<AbortController | null>(null);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useImperativeHandle(
    inputRef,
    () => ({
      focus() {
        setPreview(false);
        requestAnimationFrame(() => textarea.current?.focus());
      },
    }),
    [],
  );

  useEffect(() => () => controller.current?.abort(), []);

  useLayoutEffect(() => {
    if (!textarea.current) return;
    const next = textarea.current.value;
    if (insertion.current && latest.current !== next)
      insertion.current = moveSelection(
        insertion.current,
        latest.current,
        next,
      );
    latest.current = next;
  }, [value]);

  function rememberSelection(element: HTMLTextAreaElement) {
    selection.current = {
      start: element.selectionStart,
      end: element.selectionEnd,
    };
  }

  async function importFiles(files: File[]) {
    if (disabled || controller.current) return;
    const current = new AbortController();
    controller.current = current;
    insertion.current = selection.current ?? {
      start: latest.current.length,
      end: latest.current.length,
    };
    setUploadError('');
    setUploading(true);
    onImportingChange?.(true);
    try {
      if (
        files.length > 20 ||
        files.reduce((total, file) => total + file.size, 0) > 16 * 1024 * 1024
      )
        throw new Error(
          'Notation files exceed the supported save limit (20 files, 16 MiB total).',
        );
      const selected: string[] = [];
      for (const file of files) {
        const notation = await importNotation(file);
        if (current.signal.aborted) return;
        selected.push(notation);
      }
      setPreview(false);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      if (current.signal.aborted || !insertion.current) return;
      const input = textarea.current;
      if (!input || typeof input.ownerDocument.execCommand !== 'function')
        throw new Error('The notation import failed.');
      const body = input.value;
      const before = body.slice(0, insertion.current.start);
      const after = body.slice(insertion.current.end);
      const prefix = before ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
      const suffix = after ? (after.startsWith('\n') ? '\n' : '\n\n') : '\n\n';
      const markdown = `${prefix}${selected.map((source) => `\`\`\`tab\n---\n${source}\n\`\`\``).join('\n\n')}${suffix}`;
      const next = `${before}${markdown}${after}`;
      if (next.length > maxLength)
        throw new Error('Body exceeds the supported length.');
      const validation = tutorialNotation(next);
      if (validation.error) throw new Error(validation.error);
      if (validation.proseLength > 100_000)
        throw new Error('Body exceeds 100000 prose characters.');
      const range = insertion.current;
      insertion.current = null;
      input.blur();
      input.focus({ preventScroll: true });
      input.setSelectionRange(range.start, range.end);
      // The native editing transaction preserves the textarea undo history.
      if (!input.ownerDocument.execCommand('insertText', false, markdown))
        throw new Error('The notation import failed.');
    } catch (error) {
      if (!current.signal.aborted) {
        insertion.current = null;
        setUploadError(
          error instanceof Error
            ? error.message
            : 'The notation import failed.',
        );
      }
    } finally {
      if (!current.signal.aborted) {
        controller.current = null;
        setUploading(false);
        onImportingChange?.(false);
      }
    }
  }

  const validationFeedback = error && (
    <p className={field.invalidFeedback} id={`${id}-error`} role="alert">
      {error}
    </p>
  );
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
        <NotationSource
          value={value}
          textarea={textarea}
          diagnostics={diagnostics}
        >
          <textarea
            id={`${id}-body`}
            className={`${field.input} ${field.textarea}`}
            rows={12}
            maxLength={maxLength}
            required
            disabled={disabled}
            name={name}
            value={value}
            aria-invalid={Boolean(error)}
            aria-describedby={
              [
                error ? `${id}-error` : '',
                diagnostics.length ? `${id}-diagnostics` : '',
              ]
                .filter(Boolean)
                .join(' ') || undefined
            }
            onChange={(event) => {
              const next = event.currentTarget.value;
              if (insertion.current)
                insertion.current = moveSelection(
                  insertion.current,
                  latest.current,
                  next,
                );
              latest.current = next;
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
              const files = [...event.dataTransfer.files];
              if (files.length) void importFiles(files);
            }}
            ref={textarea}
          />
        </NotationSource>
        {!preview && validationFeedback}
        <label className={styles.upload}>
          Tab file (.gp, .gpx, .gp5, .gp4, .gp3, .xml, .musicxml, .mxl)
          <input
            type="file"
            multiple
            accept=".gp,.gpx,.gp5,.gp4,.gp3,.xml,.musicxml,.mxl"
            disabled={uploading || disabled}
            onChange={(event) => {
              const files = [...(event.currentTarget.files ?? [])];
              event.currentTarget.value = '';
              if (files.length) void importFiles(files);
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
        {preview && <MarkdownBody body={value} allowDownload />}
      </div>
      {preview && validationFeedback}
      {diagnostics.length > 0 && (
        <ul id={`${id}-diagnostics`}>
          {diagnostics.map((diagnostic) => (
            <li
              key={`${diagnostic.start}:${diagnostic.end}:${diagnostic.message}`}
            >
              {diagnostic.message}
            </li>
          ))}
        </ul>
      )}
      {uploading && <p role="status">Importing notation...</p>}
      {uploadError && <p role="alert">{uploadError}</p>}
    </div>
  );
}
