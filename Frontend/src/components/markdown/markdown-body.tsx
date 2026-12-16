import ReactMarkdown, { type Components } from 'react-markdown';

import styles from './markdown-body.module.css';
import { httpsUrl, youtubeVideoId } from './youtube';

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
  pre: ({ children, node }) => {
    const code = node?.children[0];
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

export function MarkdownBody({ body }: { body: string }) {
  return (
    <div className={styles.body}>
      <ReactMarkdown
        skipHtml
        urlTransform={(value) => httpsUrl(value)?.href ?? ''}
        components={components}
      >
        {body}
      </ReactMarkdown>
    </div>
  );
}
