import { useId, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import { lookupLabel, matchesLookup } from '@/utils/lookup';

import styles from './guitarist-link-list.module.css';

type Entry = { id: number; name: string; isPrimary?: boolean };

export function GuitaristLinkList({
  entries,
  label,
  path,
  onRemove,
  extra,
}: {
  entries: readonly Entry[];
  label: string;
  path?: string;
  onRemove?: (id: number) => void;
  extra?: ((entry: Entry) => ReactNode) | undefined;
}) {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const matches = useMemo(
    () => entries.filter((entry) => matchesLookup(entry, search)),
    [entries, search],
  );
  const pages = Math.max(1, Math.ceil(matches.length / 20));
  const currentPage = Math.min(page, pages);
  const offset = (currentPage - 1) * 20;
  return (
    <div>
      {(entries.length > 20 || search) && (
        <div className={field.control}>
          <label htmlFor={searchId}>
            Filter {label.toLowerCase()} by name or #ID
          </label>
          <input
            id={searchId}
            className={field.input}
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault();
            }}
          />
        </div>
      )}
      <p role="status">
        {matches.length === 0
          ? 'No matching links.'
          : `${offset + 1}-${Math.min(offset + 20, matches.length)} of ${matches.length}`}
        {search ? ` (${entries.length} total linked)` : ' linked'}
      </p>
      <ul className={styles.list}>
        {matches.slice(offset, offset + 20).map((entry) => (
          <li key={entry.id} className={styles.row}>
            <span className={styles.name}>
              {path ? (
                <Link to={`${path}/${entry.id}`}>{lookupLabel(entry)}</Link>
              ) : (
                lookupLabel(entry)
              )}
              {!extra && entry.isPrimary ? ' (Primary)' : ''}
            </span>
            {(extra || onRemove) && (
              <div className={styles.controls}>
                {extra?.(entry)}
                {onRemove && (
                  <button
                    type="button"
                    className={actions.secondary}
                    aria-label={`Remove ${label.toLowerCase()} ${lookupLabel(entry)}`}
                    onClick={() => onRemove(entry.id)}
                  >
                    Remove
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className={actions.bottomRow}>
          <button
            type="button"
            className={actions.secondary}
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous {label.toLowerCase()}
          </button>
          <span>
            Page {currentPage} of {pages}
          </span>
          <button
            type="button"
            className={actions.secondary}
            disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}
          >
            Next {label.toLowerCase()}
          </button>
        </div>
      )}
    </div>
  );
}
