import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { MdChevronRight, MdClose } from 'react-icons/md';

import { EntityLookup } from '@/components/entities/entity-lookup';
import actions from '@/components/ui/actions.module.css';
import fieldStyles from '@/components/ui/form/field.module.css';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import { filterComparisons } from '@/lib/entities/filter-tree';
import {
  fixedChoiceCondition,
  readFixedChoices,
} from '@/lib/entities/fixed-choice-filter';
import type {
  FilterCategory,
  FilterCondition,
  FilterComparison,
  FilterField,
  FilterGroup,
  FilterOption,
  FilterValue,
} from '@/types/entity-filters';
import { canRefetchAfterRateLimit } from '@/utils/errors';
import { SoundProfileFilterDialog } from '@/components/sound-profile/sound-profile-filter-dialog';

import styles from './filter-tree-search.module.css';
import type { FilterEditorState } from './filter-editor-state';
import { FixedChoiceFilter } from './fixed-choice-filter';

type Entry = FilterCategory | FilterField;

function FieldValues({
  field: { label, Options, valueType, values, showIds = true },
  onSelect,
}: {
  field: FilterField;
  onSelect: (value: FilterValue) => void;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const [number, setNumber] = useState('');
  const numericInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    numericInput.current?.focus();
  }, []);
  if (valueType === 'boolean')
    return (
      <div>
        {values?.map(({ id, name }) => (
          <button
            key={String(id)}
            type="button"
            className={actions.secondary}
            onClick={() => onSelect(id)}
          >
            {name}
          </button>
        ))}
      </div>
    );
  if (valueType === 'number' || valueType === 'integer')
    return (
      <label>
        {label}
        <input
          type="number"
          min="0"
          step={valueType === 'integer' ? '1' : 'any'}
          value={number}
          ref={numericInput}
          onChange={(event) => setNumber(event.currentTarget.value)}
        />
        <button
          type="button"
          className={actions.secondary}
          disabled={
            !number ||
            !Number.isFinite(Number(number)) ||
            Number(number) < 0 ||
            (valueType === 'integer' && !Number.isInteger(Number(number)))
          }
          onClick={() => onSelect(Number(number))}
        >
          Add
        </button>
      </label>
    );
  if (valueType === 'date')
    return (
      <label>
        {label}
        <input
          type="date"
          onChange={(event) => {
            if (event.currentTarget.value)
              onSelect(`${event.currentTarget.value}T00:00:00Z`);
          }}
        />
      </label>
    );
  return (
    <Options open query={query} value={null}>
      {({ results, pending, error, retry }) => (
        <EntityLookup<FilterOption>
          label={label}
          plural={`${label.toLowerCase()} options`}
          selected={null}
          onSelect={(option) => {
            if (option) onSelect(option.id);
          }}
          query={query}
          onSearch={(search) => {
            if (search !== query) setQuery(search);
            else if (canRefetchAfterRateLimit(error)) retry?.();
          }}
          results={results}
          groupBy={(option) => option.group}
          showIds={showIds}
          pending={pending}
          error={error}
          focusOnMount
          inlineMenu
        />
      )}
    </Options>
  );
}

function FieldConditionPicker({
  field,
  onSelect,
}: {
  field: FilterField;
  onSelect: (condition: FilterCondition) => void;
}) {
  const [comparison, setComparison] = useState<FilterComparison>('eq');
  const comparisons = filterComparisons(field);
  return (
    <div>
      {comparisons.length > 1 && (
        <label>
          Comparison
          <select
            aria-label={`${field.label} comparison`}
            className={fieldStyles.input}
            value={comparison}
            onChange={(event) => {
              const selected = comparisons.find(
                ([key]) => key === event.currentTarget.value,
              )?.[0];
              if (selected) setComparison(selected);
            }}
          >
            {comparisons.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      <FieldValues
        field={field}
        onSelect={(value) =>
          onSelect({
            field: field.key,
            value,
            ...(comparison === 'eq' ? {} : { comparison }),
          })
        }
      />
    </div>
  );
}

export function FilterFieldPicker({
  entries,
  allowGroup,
  trigger,
  onSelect,
  onGroup,
  onClose,
  editor,
  draftKey,
  choiceItems,
  onChoiceChange,
}: {
  entries: readonly Entry[];
  allowGroup: boolean;
  trigger: RefObject<HTMLButtonElement | null>;
  onSelect: (condition: FilterCondition) => void;
  onGroup: () => void;
  onClose: () => void;
  editor: FilterEditorState;
  draftKey: string;
  choiceItems: readonly FilterGroup['items'][number][];
  onChoiceChange: (
    field: FilterField,
    condition: FilterGroup['items'][number] | null,
  ) => void;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const returnKey = useRef<string | null>(null);
  const [path, setPath] = useState<Entry[]>([]);
  const [excluded, setExcluded] = useState(false);
  const current = path.at(-1);
  const field = current && !('items' in current) ? current : null;
  const choiceSelection =
    field &&
    choiceItems.flatMap((item) => {
      const selection = readFixedChoices(item, field);
      return selection ? [selection] : [];
    })[0];
  const level = current && 'items' in current ? current.items : entries;

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const position = () => {
      panel.current?.style.setProperty(
        '--picker-viewport-top',
        `${viewport.offsetTop}px`,
      );
      panel.current?.style.setProperty(
        '--picker-viewport-height',
        `${viewport.height}px`,
      );
    };
    position();
    viewport.addEventListener('resize', position);
    viewport.addEventListener('scroll', position);
    return () => {
      viewport.removeEventListener('resize', position);
      viewport.removeEventListener('scroll', position);
    };
  }, []);

  useLayoutEffect(() => {
    if (field) return;
    const buttons =
      choices.current?.querySelectorAll<HTMLButtonElement>('button');
    const target = Array.from(buttons ?? []).find(
      (button) => button.dataset.key === returnKey.current,
    );
    (target ?? buttons?.[0] ?? panel.current)?.focus();
    returnKey.current = null;
  }, [path, field]);

  useEffect(() => {
    if (field?.valueType === 'soundProfile') return;
    const outside = (event: MouseEvent) => {
      if (
        !event
          .composedPath()
          .some(
            (target) => target === panel.current || target === trigger.current,
          )
      ) {
        if (field?.fixedChoices) {
          event.preventDefault();
          trigger.current?.focus();
        }
        onClose();
      }
    };
    const eventName = field?.fixedChoices ? 'click' : 'pointerdown';
    const capture = field?.fixedChoices === true;
    document.addEventListener(eventName, outside, capture);
    return () => document.removeEventListener(eventName, outside, capture);
  }, [onClose, trigger, field]);

  function navigate(depth: number) {
    returnKey.current = path[depth]?.key ?? null;
    setExcluded(false);
    setPath(path.slice(0, depth));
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
    const buttons = Array.from(
      choices.current?.querySelectorAll<HTMLButtonElement>('button') ?? [],
    );
    const index = buttons.indexOf(event.currentTarget);
    if (index < 0) return;
    event.preventDefault();
    const offset =
      event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1;
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? buttons.length - 1
          : (index + offset + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }

  if (field?.valueType === 'soundProfile')
    return (
      <SoundProfileFilterDialog
        drafts={editor.drafts}
        draftKey={draftKey}
        returnFocus={trigger}
        onClose={onClose}
        onApply={(value) => {
          const condition = { field: 'soundProfile' as const, value };
          const draft = editor.drafts.get(draftKey);
          if (draft) editor.drafts.set(editor.id(condition), draft);
          editor.drafts.delete(draftKey);
          onSelect(condition);
        }}
      />
    );

  return (
    <div
      ref={panel}
      className={`${styles.panel} ${styles.addPanel}`}
      style={{ zIndex: Z_INDEX_RECORD.feedback }}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      onBlur={(event) => {
        if (
          !field?.fixedChoices &&
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget) &&
          !trigger.current?.contains(event.relatedTarget)
        )
          onClose();
      }}
      onKeyDownCapture={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          trigger.current?.focus();
          onClose();
        }
      }}
    >
      <div className={styles.pickerHeader}>
        <strong id={titleId}>Add field</strong>
        <button
          type="button"
          className={`${actions.secondary} ${styles.clear}`}
          aria-label="Close Add field"
          onClick={() => {
            trigger.current?.focus();
            onClose();
          }}
        >
          <MdClose aria-hidden="true" />
        </button>
      </div>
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
          {path.map((entry, index) => (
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
      {field?.fixedChoices ? (
        <FixedChoiceFilter
          key={field.key}
          definition={field}
          inline
          selection={
            choiceSelection ?? {
              values: [],
              excluded,
            }
          }
          onChange={(selection) => {
            setExcluded(selection.excluded);
            onChoiceChange(field, fixedChoiceCondition(field, selection));
          }}
        />
      ) : field ? (
        <FieldConditionPicker
          key={field.key}
          field={field}
          onSelect={onSelect}
        />
      ) : (
        <div ref={choices} className={styles.pickerChoices}>
          {path.length === 0 && allowGroup && (
            <button type="button" onKeyDown={moveChoice} onClick={onGroup}>
              And/Or
            </button>
          )}
          {level.map((entry) => (
            <button
              key={entry.key}
              data-key={entry.key}
              type="button"
              onKeyDown={moveChoice}
              onClick={() => {
                setExcluded(false);
                setPath([...path, entry]);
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
      )}
    </div>
  );
}
