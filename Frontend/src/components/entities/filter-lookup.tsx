import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import { EntityLookup } from '@/components/entities/entity-lookup';
import actions from '@/components/ui/actions.module.css';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import type {
  FilterComparison,
  FilterField,
  FilterOption,
  FilterValue,
} from '@/types/entity-filters';

import styles from './filter-tree-search.module.css';
import { FilterMatchChoices } from './filter-match-choices';
import { filterComparisons } from '@/lib/entities/filter-tree';
import { FilterNodeActions, type FilterActions } from './filter-node-actions';

export function FilterLookup({
  definition,
  value,
  comparison = 'eq',
  onChange,
  onDismiss,
  actions: operations,
}: {
  definition: FilterField;
  value: FilterValue | null;
  comparison?: FilterComparison;
  onChange: (id: FilterValue | null, comparison?: FilterComparison) => void;
  onDismiss?: (restoreFocus: boolean) => void;
  actions?: FilterActions;
}) {
  const { label, Options, valueType, showIds = true } = definition;
  const comparisons = filterComparisons(definition);
  const [draftComparison, setDraftComparison] =
    useState<FilterComparison>('eq');
  const selectedComparison = value === null ? draftComparison : comparison;
  const panelId = useId();
  const group = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(onDismiss !== undefined);
  const [query, setQuery] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const close = useCallback(
    (restoreFocus = false) => {
      setOpen(false);
      setQuery(null);
      setDraftComparison('eq');
      if (onDismiss) onDismiss(restoreFocus);
      else if (restoreFocus) trigger.current?.focus();
    },
    [onDismiss],
  );
  useEffect(() => {
    if (!open) return;
    const dismissOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !group.current?.contains(event.target)
      )
        close();
    };
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [close, open]);

  if (valueType === 'number' || valueType === 'integer') {
    return (
      <label>
        {label}
        <input
          key={String(value)}
          type="number"
          min="0"
          step={valueType === 'integer' ? '1' : 'any'}
          defaultValue={typeof value === 'number' ? value : ''}
          onBlur={(event) => {
            if (!event.currentTarget.value) {
              onChange(null);
              return;
            }
            const number = event.currentTarget.valueAsNumber;
            if (
              Number.isFinite(number) &&
              number >= 0 &&
              (valueType !== 'integer' || Number.isInteger(number))
            )
              onChange(number);
          }}
        />
        {value !== null && (
          <button
            type="button"
            className={actions.secondary}
            aria-label={`Clear ${label.toLowerCase()} filter`}
            onClick={() => onChange(null)}
          >
            <MdClose aria-hidden="true" />
          </button>
        )}
      </label>
    );
  }

  if (valueType === 'date') {
    return (
      <label>
        {label}
        <input
          type="date"
          value={typeof value === 'string' ? value.slice(0, 10) : ''}
          onChange={(event) => {
            const date = event.currentTarget.value;
            onChange(date ? `${date}T00:00:00Z` : null);
            if (date) onDismiss?.(false);
          }}
        />
      </label>
    );
  }

  return (
    <Options open={open} query={query} value={value}>
      {({
        name,
        results,
        pending,
        error,
        selectedError,
        selectedResolved,
        refresh,
        retry,
      }) => {
        const selection = name ?? (showIds ? `#${value}` : undefined);
        const summary =
          value === null || selection === undefined
            ? label
            : `${label}: ${selection}`;
        const caption = comparison === 'ne' ? `≠ ${summary}` : summary;
        const hasError = error !== null || selectedError !== null;
        const feedback =
          selectedError?.message ??
          (query === null ? error?.message : undefined) ??
          (value !== null && selectedResolved && name === undefined
            ? `${label}${showIds ? ` #${value}` : ''} was not found.`
            : null);
        return (
          <div
            ref={group}
            className={styles.filter}
            data-selected={value !== null || undefined}
            role="group"
            aria-label={`${label} filter`}
            onBlur={(event) => {
              if (
                event.relatedTarget &&
                !event.currentTarget.contains(event.relatedTarget)
              )
                close();
            }}
            onKeyDownCapture={(event) => {
              if (open && event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close(true);
              }
            }}
          >
            <button
              ref={trigger}
              type="button"
              className={`${actions.secondary} ${styles.trigger}`}
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              onClick={() => {
                if (open) close(true);
                else setOpen(true);
              }}
            >
              <span title={caption}>{caption}</span>
              <MdExpandMore className={styles.chevron} aria-hidden="true" />
            </button>
            {value !== null && (
              <button
                className={`${actions.secondary} ${styles.clear}`}
                type="button"
                aria-label={`Clear ${label.toLowerCase()} filter`}
                onClick={() => {
                  close(true);
                  onChange(null);
                }}
              >
                <MdClose aria-hidden="true" />
              </button>
            )}
            {feedback && (
              <span className={styles.error} role="status">
                {feedback}
              </span>
            )}
            {hasError && retry && (!open || !refresh) && (
              <button
                type="button"
                className={actions.secondary}
                aria-label={`Retry ${label.toLowerCase()} options`}
                onClick={retry}
              >
                Try again
              </button>
            )}
            {open && (
              <div
                id={panelId}
                className={styles.panel}
                style={{ zIndex: Z_INDEX_RECORD.feedback }}
              >
                <div className={styles.pickerHeader}>
                  <strong>{label}</strong>
                  {operations && (
                    <FilterNodeActions
                      label={label}
                      actions={operations}
                      onResult={(error) => {
                        setActionError(error);
                        if (!error) close();
                      }}
                    />
                  )}
                </div>
                {actionError && (
                  <p className={styles.error} role="alert">
                    {actionError}
                  </p>
                )}
                {comparisons.length > 1 && (
                  <FilterMatchChoices
                    label={`${label} comparison`}
                    choices={comparisons.map(([value, label]) => ({
                      value,
                      label:
                        value === 'eq'
                          ? (definition.matchLabels?.positive ?? label)
                          : (definition.matchLabels?.negative ?? label),
                    }))}
                    selected={selectedComparison}
                    onChange={(selected) => {
                      setDraftComparison(selected);
                      if (value !== null) onChange(value, selected);
                    }}
                  />
                )}
                <EntityLookup<FilterOption>
                  label={label}
                  plural={`${label.toLowerCase()} options`}
                  selected={null}
                  onSelect={(option) => {
                    if (option) {
                      close(true);
                      onChange(option.id, selectedComparison);
                    }
                  }}
                  query={query}
                  onSearch={setQuery}
                  results={results}
                  groupBy={(option) => option.group}
                  showIds={showIds}
                  pending={pending}
                  error={error}
                  focusOnMount
                  inlineMenu
                />
                {refresh && (
                  <button
                    type="button"
                    className={actions.secondary}
                    disabled={pending}
                    aria-label={
                      hasError
                        ? `Retry ${label.toLowerCase()} options`
                        : undefined
                    }
                    onClick={refresh}
                  >
                    {hasError ? 'Try again' : 'Refresh options'}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      }}
    </Options>
  );
}
