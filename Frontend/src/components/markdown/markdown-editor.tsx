import { useLayoutEffect, useRef, useState } from 'react';

import { TextArea } from '@/components/ui/form/text-area';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';

import { MarkdownBody } from './markdown-body';
import { NotationUpload } from './notation-upload';
import { httpsUrl, youtubeVideoId } from './youtube';
import styles from './markdown-editor.module.css';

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
  const textarea = useRef<HTMLTextAreaElement | null>(null);
  const caret = useRef<number | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [videoError, setVideoError] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [altError, setAltError] = useState(false);
  const [previewed, setPreviewed] = useState(false);

  useLayoutEffect(() => {
    if (caret.current === null) return;
    textarea.current?.focus();
    textarea.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [value]);

  function insert(markdown: string) {
    const start = textarea.current?.selectionStart ?? value.length;
    const end = textarea.current?.selectionEnd ?? start;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const prefix = before ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
    const suffix = after ? (after.startsWith('\n') ? '\n' : '\n\n') : '\n\n';
    const inserted = `${prefix}${markdown}${suffix}`;
    caret.current = before.length + inserted.length;
    onChange(`${before}${inserted}${after}`);
  }

  return (
    <div className={styles.editor}>
      <TextArea
        label="Body"
        rows={12}
        maxLength={maxLength}
        required
        name={name}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        onBlur={onBlur}
        ref={(element) => {
          textarea.current = element;
          inputRef(element);
        }}
        error={error}
      />
      <NotationUpload insert={insert} />
      <details className={styles.disclosure}>
        <summary>Insert media</summary>
        <div className={styles.media}>
          <div>
            <TextInput
              label="YouTube URL"
              type="url"
              value={videoUrl}
              error={videoError ? 'Invalid YouTube URL.' : undefined}
              onChange={(event) => {
                setVideoUrl(event.currentTarget.value);
                setVideoError(false);
              }}
            />
            <TextInput
              label="Caption"
              value={caption}
              onChange={(event) => setCaption(event.currentTarget.value)}
            />
            <button
              className={actions.secondary}
              type="button"
              onClick={() => {
                const id = youtubeVideoId(videoUrl);
                setVideoError(id === null);
                if (!id) return;
                const text = caption.trim();
                const fence = '`'.repeat(
                  Math.max(
                    3,
                    ...(text.match(/`+/g) ?? []).map((run) => run.length + 1),
                  ),
                );
                insert(
                  `${fence}youtube\nhttps://www.youtube.com/watch?v=${id}${text ? `\n${text}` : ''}\n${fence}`,
                );
                setVideoUrl('');
                setCaption('');
              }}
            >
              Insert video
            </button>
          </div>
          <div>
            <TextInput
              label="Image URL"
              type="url"
              value={imageUrl}
              error={imageError ? 'Invalid HTTPS image URL.' : undefined}
              onChange={(event) => {
                setImageUrl(event.currentTarget.value);
                setImageError(false);
              }}
            />
            <TextInput
              label="Alternative text"
              value={alt}
              error={altError ? 'Alternative text is required.' : undefined}
              onChange={(event) => {
                setAlt(event.currentTarget.value);
                setAltError(false);
              }}
            />
            <button
              className={actions.secondary}
              type="button"
              onClick={() => {
                const url = httpsUrl(imageUrl);
                setImageError(url === null);
                setAltError(!alt.trim());
                if (!url || !alt.trim()) return;
                const description = alt.trim().replace(/[\\[\]]/g, '\\$&');
                insert(`![${description}](<${url.href}>)`);
                setImageUrl('');
                setAlt('');
              }}
            >
              Insert image
            </button>
          </div>
        </div>
      </details>
      <details
        className={styles.disclosure}
        onToggle={(event) => {
          if (event.currentTarget.open) setPreviewed(true);
        }}
      >
        <summary>Preview</summary>
        {previewed && <MarkdownBody body={value} onNotationChange={onChange} />}
      </details>
    </div>
  );
}
