import { isExternalLink } from '@/utils/external-link';

import type { Guitarist } from '../types/guitarist';

import styles from './guitarist-external-links.module.css';

export function GuitaristExternalLinks({
  websites,
  platforms,
}: {
  websites?: Guitarist['websites'];
  platforms?: Guitarist['platforms'];
}) {
  const links =
    websites?.map((url) => ({ url, label: url })) ??
    platforms?.map(({ platform, url }) => ({
      url,
      label: `${platform}: ${url}`,
    })) ??
    [];
  if (links.length === 0) return null;
  return (
    <ol className={styles.links}>
      {links.map(({ url, label }, index) => (
        <li key={index}>
          {isExternalLink(url) ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          ) : (
            <span>{label} (invalid URL)</span>
          )}
        </li>
      ))}
    </ol>
  );
}
