import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { MdChevronRight } from 'react-icons/md';

import type {
  FilterCategory,
  FilterContext,
  FilterContexts,
  FilterField,
} from '@/types/entity-filters';
import { fieldsetContext } from '@/lib/entities/scoped-filter';

import styles from './filter-tree-search.module.css';

export type FilterCreationFrame = { kind: 'scope' | 'fieldset'; key: string };
type Entry = FilterCategory | FilterField;
export type FilterNavigation = {
  entry: Entry;
  context: FilterContext;
  frame?: FilterCreationFrame;
};

export function FilterFieldPicker({
  context,
  contexts,
  allowGroup,
  onCreate,
  onGroup,
  initialPath,
}: {
  context: FilterContext;
  contexts: FilterContexts;
  allowGroup: boolean;
  onCreate: (
    field: FilterField,
    frames: readonly FilterCreationFrame[],
    path: readonly FilterNavigation[],
  ) => string | null;
  onGroup: (frames: readonly FilterCreationFrame[]) => string | null;
  initialPath: readonly FilterNavigation[];
}) {
  const [path, setPath] = useState<readonly FilterNavigation[]>(initialPath);
  const [error, setError] = useState<string | null>(null);
  const choices = useRef<HTMLDivElement>(null);
  const returnKey = useRef<string | null>(null);
  const current = path.at(-1);
  const activeContext = current?.context ?? context;
  const entries =
    current && 'items' in current.entry && !current.frame
      ? current.entry.items
      : (activeContext.categories ?? activeContext.fields);
  const frames = path.flatMap((item) => (item.frame ? [item.frame] : []));
  useLayoutEffect(() => {
    const buttons = [
      ...(choices.current?.querySelectorAll<HTMLButtonElement>('button') ?? []),
    ];
    (
      buttons.find((button) => button.dataset.key === returnKey.current) ??
      buttons[0]
    )?.focus();
    returnKey.current = null;
  }, [path]);

  function navigate(depth: number) {
    returnKey.current = path[depth]?.entry.key ?? null;
    setPath(path.slice(0, depth));
    setError(null);
  }
  function moveChoice(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      ![
        'ArrowDown',
        'ArrowUp',
        'ArrowLeft',
        'ArrowRight',
        'Home',
        'End',
      ].includes(event.key)
    )
      return;
    const buttons = [
      ...(choices.current?.querySelectorAll<HTMLButtonElement>('button') ?? []),
    ];
    const index = buttons.indexOf(event.currentTarget);
    if (index < 0) return;
    event.preventDefault();
    const offset =
      event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1;
    buttons[
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? buttons.length - 1
          : (index + offset + buttons.length) % buttons.length
    ]?.focus();
  }
  return (
    <>
      {path.length > 0 && (
        <nav className={styles.breadcrumbs} aria-label="Field picker path">
          <button
            type="button"
            className={styles.pickerLink}
            aria-label="Back to previous field level"
            onClick={() => navigate(path.length - 1)}
          >
            Back
          </button>
          {path.map(({ entry }, index) => (
            <span key={index}>
              {index > 0 && <MdChevronRight aria-hidden="true" />}
              {index === path.length - 1 ? (
                <span aria-current="page">{entry.label}</span>
              ) : (
                <button
                  type="button"
                  className={styles.pickerLink}
                  onClick={() => navigate(index + 1)}
                >
                  {entry.label}
                </button>
              )}
            </span>
          ))}
        </nav>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div ref={choices} className={styles.pickerChoices}>
        {allowGroup && (
          <button
            type="button"
            onKeyDown={moveChoice}
            onClick={() => setError(onGroup(frames))}
          >
            And/Or
          </button>
        )}
        {entries.map((entry) => (
          <button
            type="button"
            key={entry.key}
            data-key={entry.key}
            onKeyDown={moveChoice}
            onClick={() => {
              const fieldset = 'items' in entry ? entry.fieldset : undefined;
              if (fieldset) {
                setPath([
                  ...path,
                  {
                    entry,
                    context: fieldsetContext(activeContext, fieldset),
                    frame: { kind: 'fieldset', key: fieldset },
                  },
                ]);
              } else if ('items' in entry) {
                setPath([...path, { entry, context: activeContext }]);
              } else {
                const scope = activeContext.scopes[entry.key];
                if (scope) {
                  const target = contexts[scope.context];
                  if (!target)
                    throw new Error('Missing related filter context.');
                  setPath([
                    ...path,
                    {
                      entry,
                      context: target,
                      frame: { kind: 'scope', key: entry.key },
                    },
                  ]);
                } else setError(onCreate(entry, frames, path));
              }
            }}
          >
            <span>
              {'items' in entry
                ? entry.label
                : (entry.pickerLabel ?? entry.label)}
            </span>
            <MdChevronRight aria-hidden="true" />
          </button>
        ))}
      </div>
    </>
  );
}
