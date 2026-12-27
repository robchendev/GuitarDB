import { diffArrays } from 'diff';

import diffStyles from '@/components/entities/entity-revision.module.css';
import { isExternalLink } from '@/utils/external-link';

import type { Guitarist } from '../types/guitarist';

import styles from './guitarist-external-links.module.css';
import { StreamingPlatformIcon } from './streaming-platform-icon';

export function GuitaristExternalLinks({
  platforms,
  comparison,
}: {
  platforms: Guitarist['platforms'];
  comparison?: {
    platforms: Guitarist['platforms'];
    side: 'before' | 'after';
  };
}) {
  const other = comparison?.platforms ?? [];
  const links = comparison
    ? diffArrays(
        comparison.side === 'before' ? platforms : other,
        comparison.side === 'after' ? platforms : other,
        { comparator: (a, b) => a.url === b.url && a.platform === b.platform },
      )
        .filter((part) =>
          comparison.side === 'before' ? !part.added : !part.removed,
        )
        .flatMap((part) =>
          part.value.map((link) => ({
            ...link,
            change: part.added ? 'added' : part.removed ? 'removed' : undefined,
          })),
        )
    : platforms.map((link) => ({ ...link, change: undefined }));
  if (links.length === 0) return null;
  return (
    <ul className={styles.links}>
      {links.map(({ url, platform, change }, index) => (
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
          <StreamingPlatformIcon platform={platform} />
          {isExternalLink(url) ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              {`${platform}: ${url}`}
            </a>
          ) : (
            <span>{`${platform}: ${url}`} (invalid URL)</span>
          )}
        </li>
      ))}
    </ul>
  );
}
