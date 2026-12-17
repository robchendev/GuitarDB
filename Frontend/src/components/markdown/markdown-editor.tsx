import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import tabs from '@/components/ui/tabs.module.css';

import { MarkdownBody } from './markdown-body';
import { importNotation } from './notation-import';
import { LocalNotationContext, type LocalNotation } from './notation-local';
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
  onImportsChange,
  onImportingChange,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  name: string;
  inputRef: (element: HTMLTextAreaElement | null) => void;
  error?: string | undefined;
  maxLength: number;
  onImportsChange?: (imports: ReadonlyMap<string, LocalNotation>) => void;
  onImportingChange?: (importing: boolean) => void;
  disabled?: boolean;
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
  const [imports, setImports] = useState<ReadonlyMap<string, LocalNotation>>(
    new Map(),
  );
  const importsRef = useRef(imports);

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

  async function upload(files: File[]) {
    if (disabled || controller.current) return;
    const current = new AbortController();
    controller.current = current;
    insertion.current = selection.current ?? {
      start: latest.current.value.length,
      end: latest.current.value.length,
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
      const selected: [string, LocalNotation][] = [];
      for (const file of files) {
        const notation = await importNotation(file);
        if (current.signal.aborted) return;
        selected.push([crypto.randomUUID(), { file, notation }]);
      }
      if (current.signal.aborted || !insertion.current) return;
      const body = latest.current.value;
      const before = body.slice(0, insertion.current.start);
      const after = body.slice(insertion.current.end);
      const prefix = before ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
      const suffix = after ? (after.startsWith('\n') ? '\n' : '\n\n') : '\n\n';
      const markdown = `${prefix}${selected.map(([id]) => `\`\`\`tab\n${notationText(id, defaultNotationOptions)}\n\`\`\``).join('\n\n')}${suffix}`;
      const next = `${before}${markdown}${after}`;
      if (next.length > maxLength)
        throw new Error('Body exceeds the supported length.');
      const nextImports = new Map([...importsRef.current, ...selected]);
      importsRef.current = nextImports;
      setImports(nextImports);
      onImportsChange?.(nextImports);
      insertion.current = null;
      caret.current = before.length + markdown.length;
      latest.current = { ...latest.current, value: next };
      latest.current.onChange(next);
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
          disabled={disabled}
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
            const files = [...event.dataTransfer.files];
            if (files.length) void upload(files);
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
            multiple
            accept=".gp,.gp3,.gp4,.gp5,.gpx,.xml,.musicxml,.mxl"
            disabled={uploading || disabled}
            onChange={(event) => {
              const files = [...(event.currentTarget.files ?? [])];
              event.currentTarget.value = '';
              if (files.length) void upload(files);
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
        {preview && (
          <LocalNotationContext value={imports}>
            <MarkdownBody body={value} allowDownload />
          </LocalNotationContext>
        )}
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
