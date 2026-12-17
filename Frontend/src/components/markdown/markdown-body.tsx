import type { ElementContent } from 'hast';
import { createContext, lazy, Suspense, useContext } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';

import styles from './markdown-body.module.css';
import { parseNotationFence } from './notation-options';
import { NotationError } from './notation-error';
import { httpsUrl, youtubeVideoId } from './youtube';

const NotationBlock = lazy(() =>
  import('./notation-block').then((module) => ({
    default: module.NotationBlock,
  })),
);
const DownloadContext = createContext(false);
const SourceContext = createContext('');

function MarkdownNotation({
  source,
  options,
}: {
  source: string;
  options: NonNullable<ReturnType<typeof parseNotationFence>>['options'];
}) {
  const allowDownload = useContext(DownloadContext);
  return (
    <NotationBlock
      source={source}
      options={options}
      allowDownload={allowDownload}
    />
  );
}

function textContent(node: ElementContent): string {
  return node.type === 'text'
    ? node.value
    : node.type === 'element'
      ? node.children.map(textContent).join('')
      : '';
}

function YouTubeVideo({ id, caption = '' }: { id: string; caption?: string }) {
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
  p: ({ node, children }) => {
    const content = node?.children.filter(
      (child) => child.type !== 'text' || child.value.trim(),
    );
    const only = content?.length === 1 ? content[0] : undefined;
    if (only?.type === 'element' && only.tagName === 'img') {
      const { src, alt } = only.properties;
      if (
        typeof src === 'string' &&
        httpsUrl(src) &&
        typeof alt === 'string' &&
        alt.trim()
      )
        return (
          <figure>
            {children}
            <figcaption>{alt}</figcaption>
          </figure>
        );
    }
    const url =
      only?.type === 'text'
        ? only.value.trim()
        : only?.type === 'element' &&
            only.tagName === 'a' &&
            typeof only.properties.href === 'string'
          ? only.properties.href
          : '';
    const id = youtubeVideoId(url);
    if (id) {
      const label = only?.type === 'element' ? textContent(only).trim() : '';
      const caption =
        label && httpsUrl(label)?.href !== httpsUrl(url)?.href ? label : '';
      return <YouTubeVideo id={id} caption={caption} />;
    }
    return <p>{children}</p>;
  },
  pre: function MarkdownPre({ children, node }) {
    const source = useContext(SourceContext);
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
      const notation =
        node?.position && !code.data?.meta
          ? parseNotationFence(
              source.slice(
                node.position.start.offset,
                node.position.end.offset,
              ),
            )
          : null;
      if (notation)
        return (
          <Suspense fallback={<p role="status">Loading notation...</p>}>
            <MarkdownNotation
              source={notation.source}
              options={notation.options}
            />
          </Suspense>
        );
      return <NotationError />;
    }
    if (
      code?.type === 'element' &&
      code.tagName === 'code' &&
      Array.isArray(code.properties.className) &&
      code.properties.className.some(
        (name) =>
          typeof name === 'string' && name.toLowerCase() === 'language-youtube',
      )
    ) {
      const text = code.children
        .filter((child) => child.type === 'text')
        .map((child) => child.value)
        .join('');
      const [url = '', ...lines] = text.trim().split('\n');
      const id = youtubeVideoId(url.trim());
      const caption = lines.join('\n').trim();
      if (id) return <YouTubeVideo id={id} caption={caption} />;
    }
    return <pre>{children}</pre>;
  },
};

export function MarkdownBody({
  body,
  allowDownload = false,
}: {
  body: string;
  allowDownload?: boolean;
}) {
  return (
    <div className={styles.body}>
      <DownloadContext value={allowDownload}>
        <SourceContext value={body}>
          <ReactMarkdown
            skipHtml
            urlTransform={(value) => httpsUrl(value)?.href ?? ''}
            components={components}
          >
            {body}
          </ReactMarkdown>
        </SourceContext>
      </DownloadContext>
    </div>
  );
}
