import { diffArrays } from 'diff';

import { isExternalLink } from '@/utils/external-link';

import diffStyles from './entity-revision.module.css';
import styles from './website-links.module.css';

export function WebsiteLinks({
  websites,
  comparison,
}: {
  websites: string[];
  comparison?: {
    websites: string[];
    side: 'before' | 'after';
  };
}) {
  const links = comparison
    ? diffArrays(
        comparison.side === 'before' ? websites : comparison.websites,
        comparison.side === 'after' ? websites : comparison.websites,
      )
        .filter((part) =>
          comparison.side === 'before' ? !part.added : !part.removed,
        )
        .flatMap((part) =>
          part.value.map((url) => ({
            url,
            change: part.added ? 'added' : part.removed ? 'removed' : undefined,
          })),
        )
    : websites.map((url) => ({ url, change: undefined }));
  if (links.length === 0) return null;
  return (
    <ul className={styles.links}>
      {links.map(({ url, change }, index) => (
        <li
          key={index}
          data-change={change}
          className={
            change === 'added'
              ? diffStyles.added
              : change === 'removed'
                ? diffStyles.removed
                : undefined
          }
        >
          {isExternalLink(url) ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              {url}
            </a>
          ) : (
            <span>{url} (invalid URL)</span>
          )}
        </li>
      ))}
    </ul>
  );
}
