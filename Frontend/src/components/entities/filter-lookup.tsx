import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import { EntityLookup } from '@/components/entities/entity-lookup';
import actions from '@/components/ui/actions.module.css';
import fieldStyles from '@/components/ui/form/field.module.css';
import { filterComparisonLabels } from '@/config/filter-match-labels';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import type {
  FilterComparison,
  FilterField,
  FilterOption,
  FilterOptionState,
  FilterValue,
} from '@/types/entity-filters';

import styles from './filter-tree-search.module.css';
import { FilterMatchChoices } from './filter-match-choices';
import { filterComparisons } from '@/lib/entities/filter-tree';
import { FilterNodeActions, type FilterActions } from './filter-node-actions';
import { useFilterPanelPosition } from './use-filter-panel-position';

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
  onChange: (
    id: FilterValue | null,
    comparison?: FilterComparison,
  ) => string | null | void;
  onDismiss?: (restoreFocus: boolean) => void;
  actions?: FilterActions;
}) {
  const { label, Options, valueType, showIds = true } = definition;
  const comparisons = filterComparisons(definition);
  const numeric = valueType === 'number' || valueType === 'integer';
  const date = valueType === 'date';
  const inputSource =
    value === null ? '' : date ? String(value).slice(0, 10) : String(value);
  const [inputDraft, setInputDraft] = useState({
    source: inputSource,
    value: inputSource,
  });
  if (inputDraft.source !== inputSource)
    setInputDraft({ source: inputSource, value: inputSource });
  const inputValue =
    inputDraft.source === inputSource ? inputDraft.value : inputSource;
  const input = useRef<HTMLInputElement>(null);
  const [draftComparison, setDraftComparison] =
    useState<FilterComparison>('eq');
  const selectedComparison = value === null ? draftComparison : comparison;
  const panelId = useId();
  const group = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(onDismiss !== undefined);
  const [query, setQuery] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  useFilterPanelPosition(open, trigger, panel);
  const close = useCallback(
    (restoreFocus = false) => {
      setOpen(false);
      setQuery(null);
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

  useEffect(() => {
    if (open && (numeric || date)) input.current?.focus();
  }, [open, numeric, date]);

  function change(next: FilterValue | null, operation = selectedComparison) {
    const error = onChange(next, operation);
    setActionError(error ?? null);
    return error;
  }

  function changeNumber() {
    if (!inputValue) return change(null);
    const number = Number(inputValue);
    if (
      Number.isFinite(number) &&
      number >= 0 &&
      (valueType !== 'integer' || Number.isInteger(number))
    )
      return change(number);
  }

  const render = ({
    name,
    results,
    pending,
    error,
    selectedError,
    selectedResolved,
    refresh,
    retry,
  }: FilterOptionState) => {
    const selection = name ?? (showIds ? `#${value}` : undefined);
    const summary = numeric
      ? value === null
        ? label
        : `${label}: ${selectedComparison === 'eq' || selectedComparison === 'ne' ? '' : `${filterComparisonLabels[selectedComparison]} `}${value}`
      : date
        ? value === null
          ? label
          : `${label}: ${String(value).slice(0, 10)}`
        : value === null || selection === undefined
          ? label
          : selection;
    const caption = selectedComparison === 'ne' ? `≠ ${summary}` : summary;
    const hasError = error !== null || selectedError !== null;
    const feedback =
      selectedError?.message ??
      (query === null ? error?.message : undefined) ??
      (!numeric &&
      !date &&
      value !== null &&
      selectedResolved &&
      name === undefined
        ? `${label}${showIds ? ` #${value}` : ''} was not found.`
        : null);
    return (
      <div
        ref={group}
        className={styles.filter}
        data-selected={value !== null || undefined}
        role="group"
        aria-label={`${label} filter`}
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
          aria-label={numeric || date ? caption : `${label}: ${caption}`}
          aria-haspopup="dialog"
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
              change(null);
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
            ref={panel}
            className={styles.panel}
            role="dialog"
            aria-label={`${label} choices`}
            style={{ zIndex: Z_INDEX_RECORD.feedback }}
          >
            <div className={styles.pickerHeader}>
              <strong id={`${panelId}-label`}>{label}</strong>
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
              <button
                type="button"
                className={`${actions.secondary} ${styles.clear}`}
                aria-label={`Close ${label.toLowerCase()} filter`}
                onClick={() => close(true)}
              >
                <MdClose aria-hidden="true" />
              </button>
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
                  if (value !== null) change(value, selected);
                }}
              />
            )}
            {numeric || date ? (
              <>
                <input
                  ref={input}
                  type={date ? 'date' : 'number'}
                  aria-label={label}
                  className={`${fieldStyles.input} ${styles.valueInput}`}
                  min={numeric ? '0' : undefined}
                  step={
                    numeric
                      ? valueType === 'integer'
                        ? '1'
                        : 'any'
                      : undefined
                  }
                  value={inputValue}
                  onChange={(event) => {
                    const next = event.currentTarget.value;
                    setInputDraft({ source: inputSource, value: next });
                    if (date) change(next ? `${next}T00:00:00Z` : null);
                  }}
                  onBlur={() => {
                    if (numeric) changeNumber();
                  }}
                />
                {numeric && (
                  <button
                    type="button"
                    className={actions.secondary}
                    disabled={
                      !inputValue ||
                      !Number.isFinite(Number(inputValue)) ||
                      Number(inputValue) < 0 ||
                      (valueType === 'integer' &&
                        !Number.isInteger(Number(inputValue)))
                    }
                    onClick={() => {
                      if (!changeNumber()) close(true);
                    }}
                  >
                    {value === null ? 'Add' : 'Apply'}
                  </button>
                )}
              </>
            ) : (
              <EntityLookup<FilterOption>
                label={label}
                labelledBy={`${panelId}-label`}
                plural={`${label.toLowerCase()} options`}
                selected={null}
                onSelect={(option) => {
                  if (option) {
                    if (!change(option.id, selectedComparison)) close(true);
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
            )}
            {refresh && (
              <button
                type="button"
                className={actions.secondary}
                disabled={pending}
                aria-label={
                  hasError ? `Retry ${label.toLowerCase()} options` : undefined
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
  };
  return numeric || date ? (
    render({
      name: undefined,
      results: undefined,
      pending: false,
      error: null,
      selectedError: null,
      selectedResolved: false,
    })
  ) : (
    <Options open={open} query={query} value={value}>
      {render}
    </Options>
  );
}
