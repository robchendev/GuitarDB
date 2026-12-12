import { diffArrays } from 'diff';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';

import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import type { RevisionDependency } from '@/types/revisions';
import { readableDateRange } from '@/utils/dates';
import { matchesLookup } from '@/utils/lookup';

import styles from './revision-dependencies.module.css';
import diffStyles from './entity-revision.module.css';

export function RevisionDependencies({
  dependencies,
  comparison,
}: {
  dependencies: RevisionDependency[];
  comparison?: {
    dependencies: RevisionDependency[];
    side: 'before' | 'after';
  };
}) {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const matches = useMemo(() => {
    const entries = comparison
      ? diffArrays(
          comparison.side === 'before' ? dependencies : comparison.dependencies,
          comparison.side === 'after' ? dependencies : comparison.dependencies,
          {
            comparator: (a, b) =>
              a.field === b.field &&
              a.revisionId === b.revisionId &&
              a.isPrimary === b.isPrimary &&
              a.startDate === b.startDate &&
              a.endDate === b.endDate,
          },
        )
          .filter((part) =>
            comparison.side === 'before' ? !part.added : !part.removed,
          )
          .flatMap((part) =>
            part.value.map((item) => ({
              ...item,
              change: part.added
                ? 'added'
                : part.removed
                  ? 'removed'
                  : undefined,
            })),
          )
      : dependencies.map((item) => ({ ...item, change: undefined }));
    return entries.filter((item) => matchesLookup(item, search));
  }, [dependencies, comparison, search]);
  const pages = Math.max(1, Math.ceil(matches.length / 20));
  const current = Math.min(page, pages);
  if (dependencies.length === 0) return null;
  return (
    <div>
      {(dependencies.length > 20 || search) && (
        <div className={field.control}>
          <label htmlFor={searchId}>Filter proposals by name or rID</label>
          <input
            id={searchId}
            className={field.input}
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
      )}
      <ul className={styles.list} aria-label="Referenced proposals">
        {matches.slice((current - 1) * 20, current * 20).map((item) => (
          <li
            key={`${item.field}-${item.revisionId}`}
            data-change={item.change}
            className={
              item.change === 'added'
                ? diffStyles.added
                : item.change === 'removed'
                  ? diffStyles.removed
                  : undefined
            }
          >
            {item.entityType}
            {': '}
            <Link
              to={`/${item.entityType.toLowerCase()}s/new/revisions/${item.revisionId}`}
            >
              {item.name} (r{item.revisionId})
            </Link>
            {' · '}
            {item.status === 'Committed'
              ? item.entityId === null
                ? 'No longer public'
                : `Ready (#${item.entityId})`
              : item.status}
            {item.isPrimary ? ' · Primary' : ''}
            {item.startDate || item.endDate
              ? ` · ${readableDateRange(item.startDate, item.endDate)}`
              : ''}
          </li>
        ))}
      </ul>
      {matches.length === 0 && <p>No matching proposals.</p>}
      {pages > 1 && (
        <div className={actions.bottomRow}>
          <button
            type="button"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            Previous proposals
          </button>
          <span>
            Page {current} of {pages}
          </span>
          <button
            type="button"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            Next proposals
          </button>
        </div>
      )}
    </div>
  );
}
