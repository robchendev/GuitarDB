import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import type { FixedChoiceSelection } from '@/lib/entities/fixed-choice-filter';
import type { FilterField } from '@/types/entity-filters';

import styles from './filter-tree-search.module.css';

export function FixedChoiceFilter({
  definition: { label, Options },
  selection,
  onChange,
  inline = false,
}: {
  definition: FilterField;
  selection: FixedChoiceSelection;
  onChange: (selection: FixedChoiceSelection) => void;
  inline?: boolean;
}) {
  const panelId = useId();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !container.current?.contains(event.target)
      ) {
        close();
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      close();
    };
    document.addEventListener('click', outside, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', escape);
    };
  }, [close, open]);
  useLayoutEffect(() => {
    if (!open) return;
    const position = () => {
      const bounds = trigger.current?.getBoundingClientRect();
      if (!bounds || !panel.current) return;
      const above = bounds.top;
      const below = window.innerHeight - bounds.bottom;
      panel.current.dataset.placement = above > below ? 'above' : 'below';
      panel.current.style.setProperty(
        '--choice-panel-space',
        `${Math.max(above, below)}px`,
      );
    };
    position();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [open]);

  return (
    <Options open={open || inline} query="" value={selection.values[0] ?? null}>
      {({ results, name, pending, error, retry }) => {
        const summary =
          selection.values.length === 0
            ? label
            : selection.values.length === 1
              ? (name ?? label)
              : `${label} (${selection.values.length})`;
        const caption = selection.excluded ? `NOT OR: ${summary}` : summary;
        const nameSummary =
          selection.values.length === 1 ? (name ?? label) : label;
        return (
          <div
            ref={container}
            className={`${styles.filter} ${styles.fixedChoice}`}
            data-selected={selection.values.length > 0 || undefined}
            role="group"
            aria-label={`${label} filter`}
            onKeyDownCapture={(event) => {
              if (open && event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close();
              }
            }}
          >
            {!inline && (
              <button
                ref={trigger}
                type="button"
                className={`${actions.secondary} ${styles.trigger}`}
                aria-label={`${label}: ${caption}`}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                onClick={() => (open ? close() : setOpen(true))}
              >
                <span className={styles.choiceCaption} title={caption}>
                  <span>
                    {selection.excluded
                      ? `NOT OR: ${nameSummary}`
                      : nameSummary}
                  </span>
                  {selection.values.length > 1 && (
                    <span className={styles.choiceCount}>
                      {` (${selection.values.length})`}
                    </span>
                  )}
                </span>
                <MdExpandMore className={styles.chevron} aria-hidden="true" />
              </button>
            )}
            {!inline && selection.values.length > 0 && (
              <button
                type="button"
                className={`${actions.secondary} ${styles.clear}`}
                aria-label={`Clear ${label.toLowerCase()} filter`}
                onClick={() => {
                  close();
                  onChange({ ...selection, values: [] });
                }}
              >
                <MdClose aria-hidden="true" />
              </button>
            )}
            {(open || inline) && (
              <div
                id={panelId}
                ref={panel}
                className={inline ? styles.inlineChoices : styles.panel}
                style={{ zIndex: Z_INDEX_RECORD.feedback }}
                role="dialog"
                aria-label={`${label} choices`}
              >
                <label className={styles.choiceMode}>
                  <select
                    className={actions.secondary}
                    aria-label={`${label} mode`}
                    value={selection.excluded ? 'ne' : 'eq'}
                    onChange={(event) =>
                      onChange({
                        ...selection,
                        excluded: event.currentTarget.value === 'ne',
                      })
                    }
                  >
                    <option value="eq">OR</option>
                    <option value="ne">NOT OR</option>
                  </select>
                </label>
                {pending && <p role="status">Loading options...</p>}
                {error && (
                  <div role="alert">
                    <p>{error.message}</p>
                    {retry && (
                      <button
                        type="button"
                        className={actions.secondary}
                        disabled={pending}
                        onClick={retry}
                      >
                        Try again
                      </button>
                    )}
                  </div>
                )}
                <div className={styles.choiceList}>
                  {results?.map(({ id, name }) => (
                    <label key={id}>
                      <input
                        type="checkbox"
                        checked={selection.values.includes(id)}
                        onChange={(event) =>
                          onChange({
                            ...selection,
                            values: event.currentTarget.checked
                              ? [...selection.values, id]
                              : selection.values.filter(
                                  (value) => value !== id,
                                ),
                          })
                        }
                      />
                      <span>{name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }}
    </Options>
  );
}
