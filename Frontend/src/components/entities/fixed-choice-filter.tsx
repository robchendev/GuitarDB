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
import fieldStyles from '@/components/ui/form/field.module.css';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import { filterChoiceMatchLabels } from '@/config/filter-match-labels';
import { filterGroupLabels } from '@/config/filter-match-labels';
import type { FixedChoiceSelection } from '@/lib/entities/fixed-choice-filter';
import type { FilterField } from '@/types/entity-filters';
import { matchesLookup } from '@/utils/lookup';

import styles from './filter-tree-search.module.css';
import { FilterSelect } from './filter-select';
import { FilterMatchChoices } from './filter-match-choices';
import { FilterNodeActions, type FilterActions } from './filter-node-actions';

export function FixedChoiceFilter({
  definition,
  selection,
  onChange,
  inline = false,
  actions: operations,
  clearable = true,
}: {
  definition: FilterField;
  selection: FixedChoiceSelection;
  onChange: (selection: FixedChoiceSelection) => string | null;
  inline?: boolean;
  actions?: FilterActions;
  clearable?: boolean;
}) {
  const {
    label,
    Options,
    searchableChoices,
    valueType,
    matchLabels,
    showIds = true,
    equalityOnly,
  } = definition;
  const panelId = useId();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [draftOperator, setDraftOperator] = useState(
    selection.operator ?? 'or',
  );
  const operator =
    selection.values.length > 1 ? (selection.operator ?? 'or') : draftOperator;
  const boolean = valueType === 'boolean';
  if (boolean && !matchLabels)
    throw new Error('Boolean filter match labels are required.');
  const negated = boolean ? selection.values[0] === false : selection.excluded;
  function change(selection: FixedChoiceSelection) {
    setValidationError(onChange(selection));
  }
  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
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
      {({
        results,
        name,
        pending,
        error,
        selectedError,
        selectedResolved,
        retry,
      }) => {
        const missing =
          selectedResolved && !boolean
            ? selection.values.filter(
                (value) => !results?.some(({ id }) => id === value),
              )
            : [];
        const feedback =
          selectedError?.message ??
          (missing.length
            ? `${label}${showIds ? ` #${missing.join(', #')}` : ''} was not found.`
            : null);
        const selectedName = boolean
          ? label
          : (name ??
            (showIds && selection.values.length === 1
              ? `#${selection.values[0]}`
              : label));
        const summary =
          selection.values.length === 0
            ? label
            : selection.values.length === 1
              ? selectedName
              : `${label} (${selection.values.length})`;
        const caption = negated ? `≠ ${summary}` : summary;
        const nameSummary =
          selection.values.length === 1 ? selectedName : label;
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
                  <span>{negated ? `≠ ${nameSummary}` : nameSummary}</span>
                  {selection.values.length > 1 && (
                    <span className={styles.choiceCount}>
                      {` (${selection.values.length})`}
                    </span>
                  )}
                </span>
                <MdExpandMore className={styles.chevron} aria-hidden="true" />
              </button>
            )}
            {!inline && clearable && selection.values.length > 0 && (
              <button
                type="button"
                className={`${actions.secondary} ${styles.clear}`}
                aria-label={`Clear ${label.toLowerCase()} filter`}
                onClick={() => {
                  close();
                  change({ ...selection, values: [] });
                }}
              >
                <MdClose aria-hidden="true" />
              </button>
            )}
            {!open && !inline && feedback && (
              <span className={styles.error} role="status">
                {feedback}
              </span>
            )}
            {!open && !inline && selectedError && retry && (
              <button
                type="button"
                className={actions.secondary}
                onClick={retry}
              >
                Try again
              </button>
            )}
            {(open || inline) && (
              <div
                id={panelId}
                ref={panel}
                className={inline ? styles.inlineChoices : styles.panel}
                style={{ zIndex: Z_INDEX_RECORD.feedback }}
                role={inline ? 'group' : 'dialog'}
                aria-label={`${label} choices`}
              >
                <div className={styles.pickerHeader}>
                  <strong>{label}</strong>
                  {operations && (
                    <FilterNodeActions
                      label={label}
                      actions={operations}
                      onResult={(error) => {
                        setValidationError(error);
                        if (!error) close();
                      }}
                    />
                  )}
                </div>
                {!boolean && (
                  <div className={styles.choiceMode}>
                    <FilterSelect
                      aria-label={`${label} mode`}
                      value={
                        selection.excluded
                          ? 'ne'
                          : valueType === 'enumSet' && operator === 'and'
                            ? 'and'
                            : 'eq'
                      }
                      disabled={equalityOnly}
                      onChange={(event) => {
                        const nextOperator =
                          event.currentTarget.value === 'and' ? 'and' : 'or';
                        const next: FixedChoiceSelection = {
                          ...selection,
                          excluded: event.currentTarget.value === 'ne',
                          ...(valueType === 'enumSet'
                            ? { operator: nextOperator }
                            : {}),
                        };
                        const error = onChange(next);
                        setValidationError(error);
                        if (!error) setDraftOperator(nextOperator);
                      }}
                    >
                      <option value="eq">
                        {matchLabels?.positive ??
                          filterChoiceMatchLabels.positive}
                      </option>
                      {valueType === 'enumSet' && !equalityOnly && (
                        <option value="and">{filterGroupLabels.and}</option>
                      )}
                      {!equalityOnly && (
                        <option value="ne">
                          {matchLabels?.negative ??
                            filterChoiceMatchLabels.negative}
                        </option>
                      )}
                    </FilterSelect>
                  </div>
                )}
                {searchableChoices && (
                  <label>
                    Search
                    <input
                      type="search"
                      className={fieldStyles.input}
                      aria-label={`${label} search`}
                      value={query}
                      onChange={(event) => setQuery(event.currentTarget.value)}
                    />
                  </label>
                )}
                {validationError && (
                  <p className={styles.error} role="alert">
                    {validationError}
                  </p>
                )}
                {feedback && !error && (
                  <p className={styles.error} role="status">
                    {feedback}
                  </p>
                )}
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
                {boolean && matchLabels ? (
                  <FilterMatchChoices
                    label={`${label} condition`}
                    choices={[
                      { value: true, label: matchLabels.positive },
                      { value: false, label: matchLabels.negative },
                    ]}
                    selected={selection.values[0] === true}
                    onChange={(value) =>
                      change({ values: [value], excluded: false })
                    }
                  />
                ) : (
                  <div className={styles.choiceList}>
                    {results
                      ?.filter((option) => matchesLookup(option, query))
                      .map(({ id, name }) => (
                        <label key={id}>
                          <input
                            type="checkbox"
                            checked={selection.values.includes(id)}
                            onChange={(event) =>
                              change({
                                ...selection,
                                ...(valueType === 'enumSet'
                                  ? { operator }
                                  : {}),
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
                )}
              </div>
            )}
          </div>
        );
      }}
    </Options>
  );
}
