import { useId, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import diffStyles from '@/components/entities/entity-revision.module.css';
import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import { readableDateRange } from '@/utils/dates';
import { lookupKey, lookupLabel, matchesLookup } from '@/utils/lookup';

import styles from './guitarist-link-list.module.css';

type Entry = {
  id: number | null;
  revisionId?: number | null;
  status?: string | undefined;
  name: string;
  isPrimary?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  removed?: boolean;
};

export function GuitaristLinkList({
  entries,
  label,
  path,
  onRemove,
  onRestore,
  extra,
  change,
}: {
  entries: readonly Entry[];
  label: string;
  path?: string;
  onRemove?: (entry: Entry) => void;
  onRestore?: (entry: Entry) => void;
  extra?: ((entry: Entry) => ReactNode) | undefined;
  change?: 'added' | 'removed' | undefined;
}) {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const matches = useMemo(
    () => entries.filter((entry) => matchesLookup(entry, search)),
    [entries, search],
  );
  const removedCount = useMemo(
    () => entries.filter((entry) => entry.removed).length,
    [entries],
  );
  const linkedCount = entries.length - removedCount;
  const pages = Math.max(1, Math.ceil(matches.length / 20));
  const currentPage = Math.min(page, pages);
  const offset = (currentPage - 1) * 20;
  const editable = Boolean(extra || onRemove || onRestore);
  const searchable = entries.length > 20 || Boolean(search);
  const filterLabel =
    label.toLowerCase() === 'guitars'
      ? `Filter ${label.toLowerCase()} by name, brand, or #ID`
      : `Filter ${label.toLowerCase()} by name or #ID`;
  return (
    <div className={editable ? undefined : styles.compact}>
      {searchable && (
        <div className={field.control}>
          <label htmlFor={searchId}>{filterLabel}</label>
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
      {(editable || searchable) && (
        <p role="status">
          {matches.length === 0
            ? 'No matching links.'
            : `${offset + 1}-${Math.min(offset + 20, matches.length)} of ${matches.length} ${removedCount ? 'entries' : 'linked'}`}
          {removedCount
            ? ` (${linkedCount} linked, ${removedCount} removed)`
            : search
              ? ` (${entries.length} total linked)`
              : ''}
        </p>
      )}
      <ul className={styles.list}>
        {matches.slice(offset, offset + 20).map((entry) => {
          const removed = entry.removed === true;
          const name =
            path && entry.id !== null ? (
              <Link to={`${path}/${entry.id}`}>{lookupLabel(entry)}</Link>
            ) : (
              lookupLabel(entry)
            );
          const action = removed ? onRestore : onRemove;
          return (
            <li
              key={lookupKey(entry)}
              className={`${styles.row}${change ? ` ${diffStyles[change]}` : ''}`}
              data-change={change}
            >
              <span className={styles.name}>
                {removed ? (
                  <>
                    <del>{name}</del>
                    <span className={styles.status}>Removed</span>
                  </>
                ) : (
                  <>
                    {name}
                    {!extra && entry.isPrimary ? ' (Primary)' : ''}
                    {!extra && (entry.startDate || entry.endDate)
                      ? ` · ${readableDateRange(entry.startDate, entry.endDate)}`
                      : ''}
                  </>
                )}
              </span>
              {(extra || action) && (
                <div className={styles.controls}>
                  {!removed && extra?.(entry)}
                  {action && (
                    <button
                      type="button"
                      className={actions.secondary}
                      aria-label={
                        removed
                          ? `Undo removal of ${lookupLabel(entry)} from ${label.toLowerCase()}`
                          : `Remove ${label.toLowerCase()} ${lookupLabel(entry)}`
                      }
                      onClick={() => action(entry)}
                    >
                      {removed ? 'Undo' : 'Remove'}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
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
