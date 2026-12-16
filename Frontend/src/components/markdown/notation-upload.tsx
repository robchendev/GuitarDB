import { lazy, Suspense, useEffect, useRef, useState } from 'react';

import actions from '@/components/ui/actions.module.css';

import { uploadNotation } from './notation-api';
import { defaultNotationOptions, notationText } from './notation-options';
import styles from './markdown-editor.module.css';

const NotationBlock = lazy(() =>
  import('./notation-block').then((module) => ({
    default: module.NotationBlock,
  })),
);

export function NotationUpload({
  insert,
}: {
  insert: (markdown: string) => void;
}) {
  const controller = useRef<AbortController | null>(null);
  const [id, setId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [options, setOptions] = useState(defaultNotationOptions);
  useEffect(() => () => controller.current?.abort(), []);

  async function upload(file: File) {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setUploading(false);
    setError('');
    setId('');
    if (file.size === 0 || file.size > 8 * 1024 * 1024) {
      setError('Notation files must be between 1 byte and 8 MiB.');
      return;
    }
    setUploading(true);
    try {
      const score = await uploadNotation(file, current.signal);
      if (!current.signal.aborted) setId(score.id);
    } catch (error) {
      if (!current.signal.aborted)
        setError(
          error instanceof Error
            ? error.message
            : 'The notation upload failed.',
        );
    } finally {
      if (!current.signal.aborted) setUploading(false);
    }
  }

  return (
    <details className={styles.disclosure}>
      <summary>Tab</summary>
      <label>
        File
        <input
          type="file"
          accept=".gp,.gp3,.gp4,.gp5,.gpx,.xml,.musicxml,.mxl"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void upload(file);
          }}
        />
      </label>
      {uploading && <p role="status">Importing notation...</p>}
      {error && <p role="alert">{error}</p>}
      {id && (
        <>
          <Suspense fallback={<p role="status">Loading notation...</p>}>
            <NotationBlock
              id={id}
              options={options}
              onOptionsChange={setOptions}
            />
          </Suspense>
          <button
            type="button"
            className={actions.secondary}
            onClick={() => {
              insert(`\`\`\`tab\n${notationText(id, options)}\n\`\`\``);
              setId('');
            }}
          >
            Insert tab
          </button>
        </>
      )}
    </details>
  );
}
