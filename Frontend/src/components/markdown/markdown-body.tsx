import { createContext, lazy, Suspense, useContext } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';

import styles from './markdown-body.module.css';
import { notationInfo, parseNotationOptions } from './notation-options';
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
      const options = parseNotationOptions(code.data?.meta);
      const start = node?.position?.start.offset;
      const newline = start === undefined ? -1 : body.indexOf('\n', start);
      const end = newline === -1 ? body.length : newline;
      const opening = start === undefined ? '' : body.slice(start, end);
      const fence = opening.match(/^(`{3,}|~{3,})/)?.[0];
      if (
        options &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          id,
        )
      )
        return (
          <Suspense fallback={<p role="status">Loading notation...</p>}>
            <NotationBlock
              id={id}
              options={options}
              onOptionsChange={
                editing && start !== undefined && fence
                  ? (next) => {
                      editing.onChange(
                        `${body.slice(0, start)}${fence}${notationInfo(next)}${opening.endsWith('\r') ? '\r' : ''}${body.slice(end)}`,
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
