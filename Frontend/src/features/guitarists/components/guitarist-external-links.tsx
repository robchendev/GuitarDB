import { diffArrays } from 'diff';

import diffStyles from '@/components/entities/entity-revision.module.css';
import { isExternalLink } from '@/utils/external-link';

import type { Guitarist } from '../types/guitarist';

import styles from './guitarist-external-links.module.css';
import { StreamingPlatformIcon } from './streaming-platform-icon';

export function GuitaristExternalLinks({
  websites,
  platforms,
  comparison,
}: {
  websites?: Guitarist['websites'];
  platforms?: Guitarist['platforms'];
  comparison?: {
    websites?: Guitarist['websites'];
    platforms?: Guitarist['platforms'];
    side: 'before' | 'after';
  };
}) {
  type Link = {
    url: string;
    platform?: Guitarist['platforms'][number]['platform'];
  };
  const content: Link[] = websites?.map((url) => ({ url })) ?? platforms ?? [];
  const other: Link[] =
    comparison?.websites?.map((url) => ({ url })) ??
    comparison?.platforms ??
    [];
  const links = comparison
    ? diffArrays(
        comparison.side === 'before' ? content : other,
        comparison.side === 'after' ? content : other,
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
    : content.map((link) => ({ ...link, change: undefined }));
  if (links.length === 0) return null;
  return (
    <ul className={styles.links}>
      {links.map(({ url, platform, change }, index) => (
        <li
          key={index}
          className={
            change === 'added'
              ? diffStyles.added
              : change === 'removed'
                ? diffStyles.removed
                : undefined
          }
        >
          {change && (
            <span className={styles.changeMarker}>
              {change === 'added' ? '+' : '-'}
            </span>
          )}
          {platform && <StreamingPlatformIcon platform={platform} />}
          {isExternalLink(url) ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              {platform ? `${platform}: ${url}` : url}
            </a>
          ) : (
            <span>{platform ? `${platform}: ${url}` : url} (invalid URL)</span>
          )}
        </li>
      ))}
    </ul>
  );
}
