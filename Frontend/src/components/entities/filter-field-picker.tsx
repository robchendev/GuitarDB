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
  FilterContext,
  FilterContexts,
} from '@/types/entity-filters';
import { canRefetchAfterRateLimit } from '@/utils/errors';
import { fieldsetContext, isScopedFilter } from '@/lib/entities/scoped-filter';
import { SoundProfileFilterEditor } from '@/components/sound-profile/sound-profile-filter-editor';
import type { SoundProfileCondition } from '@/lib/sound-profile/filter';

import styles from './filter-tree-search.module.css';
import type { FilterEditorState } from './filter-editor-state';
import { FixedChoiceFilter } from './fixed-choice-filter';
import { FilterSelect } from './filter-select';
import { FilterNodeActions, type FilterActions } from './filter-node-actions';
import { FilterMatchChoices } from './filter-match-choices';

type NavigationCategory = FilterCategory & {
  scope?: string;
  context?: FilterContext;
};
type Entry = NavigationCategory | FilterField;
const emptyChoiceItems: FilterGroup['items'] = [];

function FieldValues({
  field: { label, Options, valueType, showIds = true },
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
      {comparisons.length === 2 ? (
        <FilterMatchChoices
          label={`${field.label} comparison`}
          choices={comparisons.map(([value, label]) => ({
            value,
            label:
              value === 'eq'
                ? (field.matchLabels?.positive ?? label)
                : (field.matchLabels?.negative ?? label),
          }))}
          selected={comparison}
          onChange={setComparison}
        />
      ) : (
        comparisons.length > 1 && (
          <label>
            Comparison
            <FilterSelect
              aria-label={`${field.label} comparison`}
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
            </FilterSelect>
          </label>
        )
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

type PickerProps = {
  trigger: RefObject<HTMLButtonElement | null>;
  onSelect: (condition: FilterGroup['items'][number]) => string | null;
  onClose: () => void;
  editor: FilterEditorState;
  draftKey: string;
  actions?: FilterActions;
} & (
  | {
      editing: { field: FilterField; condition: SoundProfileCondition };
    }
  | {
      editing?: never;
      entries: readonly Entry[];
      allowGroup: boolean;
      onGroup: () => void;
      choiceItems: readonly FilterGroup['items'][number][];
      onChoiceChange: (
        key: string,
        condition: FilterGroup['items'][number] | null,
      ) => string | null;
      context?: FilterContext;
      contexts?: FilterContexts;
    }
);

export function FilterFieldPicker(props: PickerProps) {
  const { trigger, onSelect, onClose, editor, draftKey, editing } = props;
  const entries = props.editing ? [props.editing.field] : props.entries;
  const choiceItems = props.editing ? emptyChoiceItems : props.choiceItems;
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const returnKey = useRef<string | null>(null);
  const [path, setPath] = useState<Entry[]>(() =>
    editing ? [editing.field] : [],
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [excluded, setExcluded] = useState(false);
  const current = path.at(-1);
  const field = current && !('items' in current) ? current : null;
  const profile = field?.valueType === 'soundProfile';
  const frames = path.filter(
    (entry): entry is NavigationCategory =>
      'items' in entry &&
      (!!entry.scope || (!!entry.fieldset && !!entry.context)),
  );
  const context = path.reduce(
    (current, entry) =>
      'items' in entry ? (entry.context ?? current) : current,
    props.editing ? undefined : props.context,
  );
  const insertionKey = frames[0]?.fieldset ?? frames[0]?.scope ?? field?.key;
  function matchesFrame(
    entry: NavigationCategory,
    item: FilterGroup['items'][number],
  ) {
    return entry.scope
      ? isScopedFilter(item) && item.field === entry.scope
      : 'operator' in item && item.fieldset === entry.fieldset;
  }
  let currentItems = choiceItems;
  for (const frame of frames) {
    const item = currentItems.find((item) => matchesFrame(frame, item));
    currentItems = item
      ? isScopedFilter(item)
        ? item.value.items
        : 'operator' in item
          ? item.items
          : []
      : [];
  }
  const choiceSelection =
    field &&
    currentItems.flatMap((item) => {
      const selection = readFixedChoices(item, field);
      return selection ? [selection] : [];
    })[0];
  const level = current && 'items' in current ? current.items : entries;

  function insertPending(condition: FilterGroup['items'][number] | null) {
    const leafKey =
      field?.key ??
      (condition && 'field' in condition ? condition.field : undefined);
    function update(
      depth: number,
      items: readonly FilterGroup['items'][number][],
    ): FilterGroup['items'][number] | null {
      const frame = frames[depth];
      if (!frame) return condition;
      const previous = items.find((item) => matchesFrame(frame, item));
      const group: FilterGroup =
        previous && isScopedFilter(previous)
          ? previous.value
          : previous && 'operator' in previous
            ? previous
            : { operator: 'and', items: [] };
      const child = update(depth + 1, group.items);
      const nextFrame = frames[depth + 1];
      const index = group.items.findIndex((item) =>
        nextFrame
          ? matchesFrame(nextFrame, item)
          : ('field' in item && item.field === leafKey) ||
            (!!field && !!readFixedChoices(item, field)),
      );
      const nextItems = [...group.items];
      if (index >= 0) {
        if (child) {
          const old = nextItems[index];
          if (old) editor.inherit(old, child);
          nextItems.splice(index, 1, child);
        } else nextItems.splice(index, 1);
      } else if (child) nextItems.push(child);
      if (!nextItems.length) return null;
      const next = { ...group, items: nextItems };
      if (previous) editor.inherit(group, next);
      const result = frame.scope
        ? {
            field: frame.scope,
            value: next,
            ...(previous && isScopedFilter(previous) && previous.comparison
              ? { comparison: previous.comparison }
              : {}),
          }
        : { ...next, fieldset: frame.fieldset! };
      if (previous) editor.inherit(previous, result);
      return result;
    }
    return update(0, choiceItems);
  }

  function select(condition: FilterGroup['items'][number]) {
    return onSelect(insertPending(condition)!);
  }

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const position = () => {
      panel.current?.style.setProperty(
        '--picker-viewport-top',
        `${viewport?.offsetTop ?? 0}px`,
      );
      panel.current?.style.setProperty(
        '--picker-viewport-height',
        `${viewport?.height ?? window.innerHeight}px`,
      );
      const bounds = trigger.current?.getBoundingClientRect();
      if (!bounds || !panel.current) return;
      panel.current.style.setProperty(
        '--picker-anchor-left',
        `${bounds.left}px`,
      );
      const above = bounds.top;
      const below = window.innerHeight - bounds.bottom;
      panel.current.dataset.placement = above > below ? 'above' : 'below';
      panel.current.style.setProperty(
        '--picker-panel-space',
        `${Math.max(above, below)}px`,
      );
      panel.current.style.setProperty('--picker-inline-offset', '0px');
      const right = panel.current.getBoundingClientRect().right;
      const viewportInset = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      panel.current.style.setProperty(
        '--picker-inline-offset',
        `${Math.min(0, window.innerWidth - right - viewportInset)}px`,
      );
    };
    position();
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [field, trigger, choiceItems]);

  useLayoutEffect(() => {
    if (field) {
      if (profile || field.fixedChoices)
        panel.current
          ?.querySelector<HTMLElement>(
            field.searchableChoices
              ? 'input[type="search"]'
              : 'select:not([disabled]), input',
          )
          ?.focus();
      return;
    }
    const buttons =
      choices.current?.querySelectorAll<HTMLButtonElement>('button');
    const target = Array.from(buttons ?? []).find(
      (button) => button.dataset.key === returnKey.current,
    );
    (target ?? buttons?.[0] ?? panel.current)?.focus();
    returnKey.current = null;
  }, [path, field, profile]);

  useEffect(() => {
    const outside = (event: MouseEvent) => {
      if (
        !event
          .composedPath()
          .some(
            (target) => target === panel.current || target === trigger.current,
          )
      ) {
        trigger.current?.focus();
        onClose();
      }
    };
    document.addEventListener('click', outside, true);
    return () => document.removeEventListener('click', outside, true);
  }, [onClose, trigger]);

  function navigate(depth: number) {
    returnKey.current = path[depth]?.key ?? null;
    setExcluded(false);
    setValidationError(null);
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

  return (
    <div
      ref={panel}
      className={`${styles.panel} ${styles.addPanel}${profile ? ` ${styles.widePanel}` : ''}`}
      style={{ zIndex: Z_INDEX_RECORD.feedback }}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      onBlur={(event) => {
        if (
          !field?.fixedChoices &&
          !profile &&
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
        <strong id={titleId}>{profile ? 'Sound Profile' : 'Add field'}</strong>
        {props.actions && (
          <FilterNodeActions
            label={field?.label ?? 'Sound Profile'}
            actions={props.actions}
            onResult={(error) => {
              setValidationError(error);
              if (!error) onClose();
            }}
          />
        )}
        <button
          type="button"
          className={`${actions.secondary} ${styles.clear}`}
          aria-label={profile ? 'Close' : 'Close Add field'}
          onClick={() => {
            trigger.current?.focus();
            onClose();
          }}
        >
          <MdClose aria-hidden="true" />
        </button>
      </div>
      {path.length > 0 && !editing && (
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
      {validationError && (
        <p className={styles.error} role="alert">
          {validationError}
        </p>
      )}
      {profile ? (
        <SoundProfileFilterEditor
          drafts={editor.drafts}
          draftKey={draftKey}
          {...(editing ? { filter: editing.condition.value } : {})}
          onApply={(value) => {
            const condition = { field: 'soundProfile' as const, value };
            const draft = editor.drafts.get(draftKey);
            const error = select(condition);
            if (!error) {
              if (draft) editor.drafts.set(editor.id(condition), draft);
              if (!editing) editor.drafts.delete(draftKey);
            }
            return error;
          }}
        />
      ) : !props.editing && field?.fixedChoices ? (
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
            return props.onChoiceChange(
              insertionKey!,
              insertPending(fixedChoiceCondition(field, selection)),
            );
          }}
        />
      ) : field ? (
        <FieldConditionPicker
          key={field.key}
          field={field}
          onSelect={(condition) => setValidationError(select(condition))}
        />
      ) : (
        <div ref={choices} className={styles.pickerChoices}>
          {!props.editing && path.length === 0 && props.allowGroup && (
            <button
              type="button"
              onKeyDown={moveChoice}
              onClick={props.onGroup}
            >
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
                if (
                  !props.editing &&
                  'items' in entry &&
                  entry.fieldset &&
                  context?.fieldsets[entry.fieldset]
                ) {
                  const target = fieldsetContext(context, entry.fieldset);
                  setValidationError(null);
                  setPath([
                    ...path,
                    {
                      ...entry,
                      context: target,
                      items: target.categories ?? target.fields,
                    },
                  ]);
                  return;
                }
                if (
                  !props.editing &&
                  !('items' in entry) &&
                  context?.scopes[entry.key]
                ) {
                  const scope = context.scopes[entry.key]!;
                  const target = props.contexts?.[scope.context];
                  if (!target)
                    throw new Error('Missing related filter context.');
                  setValidationError(null);
                  setPath([
                    ...path,
                    {
                      key: entry.key,
                      label: entry.label,
                      scope: entry.key,
                      context: target,
                      items: target.categories ?? target.fields,
                    },
                  ]);
                  return;
                }
                if (!('items' in entry) && entry.valueType === 'boolean') {
                  setValidationError(select({ field: entry.key, value: true }));
                  return;
                }
                setExcluded(false);
                setValidationError(null);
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
