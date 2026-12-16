import { createContext, lazy, Suspense, useContext } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';

import styles from './markdown-body.module.css';
import { notationReference, updateNotationOptions } from './notation-options';
import { httpsUrl, youtubeVideoId } from './youtube';

const NotationBlock = lazy(() =>
  import('./notation-block').then((module) => ({
    default: module.NotationBlock,
  })),
);

const NotationEditingContext = createContext<{
  body: string;
  onChange: (body: string) => void;
} | null>(null);

const components: Components = {
  a: ({ href, children }) =>
    href ? (
      <a href={href} rel="noreferrer noopener">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  img: ({ src, alt }) =>
    typeof src === 'string' && src && alt?.trim() ? (
      <img src={src} alt={alt} loading="lazy" />
    ) : null,
  pre: function MarkdownPre({ children, node }) {
    const editing = useContext(NotationEditingContext);
    const body = editing?.body ?? '';
    const code = node?.children[0];
    if (
      code?.type === 'element' &&
      code.tagName === 'code' &&
      Array.isArray(code.properties.className) &&
      code.properties.className.some(
        (name) =>
          typeof name === 'string' && name.toLowerCase() === 'language-tab',
      )
    ) {
      const id = code.children
        .filter((child) => child.type === 'text')
        .map((child) => child.value)
        .join('')
        .trim();
      const reference = notationReference(id, code.data?.meta);
      const start = node?.position?.start.offset;
      const end = node?.position?.end.offset;
      if (reference)
        return (
          <Suspense fallback={<p role="status">Loading notation...</p>}>
            <NotationBlock
              id={reference.id}
              options={reference.options}
              onOptionsChange={
                editing && start !== undefined && end !== undefined
                  ? (next) => {
                      editing.onChange(
                        updateNotationOptions(
                          body,
                          start,
                          end,
                          reference.id,
                          next,
                        ),
                      );
                    }
                  : undefined
              }
            />
          </Suspense>
        );
    }
    if (
      code?.type === 'element' &&
      code.tagName === 'code' &&
      Array.isArray(code.properties.className) &&
      code.properties.className.includes('language-youtube')
    ) {
      const text = code.children
        .filter((child) => child.type === 'text')
        .map((child) => child.value)
        .join('');
      const [url = '', ...lines] = text.trim().split('\n');
      const id = youtubeVideoId(url.trim());
      const caption = lines.join('\n').trim();
      if (id) {
        return (
          <figure>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${id}`}
              title={caption || 'YouTube video'}
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
            {caption && <figcaption>{caption}</figcaption>}
          </figure>
        );
      }
    }
    return <pre>{children}</pre>;
  },
};

export function MarkdownBody({
  body,
  onNotationChange,
}: {
  body: string;
  onNotationChange?: (body: string) => void;
}) {
  return (
    <NotationEditingContext.Provider
      value={onNotationChange ? { body, onChange: onNotationChange } : null}
    >
      <div className={styles.body}>
        <ReactMarkdown
          skipHtml
          urlTransform={(value) => httpsUrl(value)?.href ?? ''}
          components={components}
        >
          {body}
        </ReactMarkdown>
      </div>
    </NotationEditingContext.Provider>
  );
}
