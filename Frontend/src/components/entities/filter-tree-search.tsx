import { useCallback, useRef, useState, type ComponentProps } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import {
  countFilterItems,
  filterComparisons,
  maxFilterDepth,
  maxFilterItems,
  maxFilterLength,
  type FilterTreeState,
  serializeFilterTree,
} from '@/lib/entities/filter-tree';
import { isSoundProfileCondition } from '@/lib/sound-profile/filter';
import type {
  FilterField,
  FilterCategory,
  FilterGroup as Group,
} from '@/types/entity-filters';

import { FilterLookup } from './filter-lookup';
import { FilterFieldPicker } from './filter-field-picker';
import styles from './filter-tree-search.module.css';
import {
  createFilterEditorState,
  type FilterEditorState,
} from './filter-editor-state';
import { SoundProfileFilterLookup } from './sound-profile-filter-lookup';

function FilterSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <span className={`${styles.selectControl} ${className ?? ''}`}>
      <select {...props} className={`${actions.secondary} ${styles.select}`} />
      <MdExpandMore className={styles.chevron} aria-hidden="true" />
    </span>
  );
}

function FilterGroup({
  group,
  fields,
  categories,
  label,
  remaining,
  depth = 0,
  onChange,
  onRemove,
  editor,
  remainingLength,
}: {
  group: Group;
  fields: readonly FilterField[];
  categories?: readonly (FilterCategory | FilterField)[];
  label: string;
  remaining: number;
  depth?: number;
  onChange: (group: Group) => void;
  onRemove?: () => void;
  editor: FilterEditorState;
  remainingLength: number;
}) {
  const add = useRef<HTMLButtonElement>(null);
  const operatorControl = useRef<HTMLSelectElement>(null);
  const subgroupToFocus = useRef<number | null>(null);
  const [adding, setAdding] = useState(false);
  const canAddGroup = depth < maxFilterDepth && remaining > 0;
  const focusGroupControl = useCallback(
    (adding = false) => {
      const enabledAdd = remaining > (adding ? 1 : 0);
      (enabledAdd ? add.current : operatorControl.current)?.focus();
    },
    [remaining],
  );
  const closePicker = useCallback(() => setAdding(false), [setAdding]);

  const quickFilters =
    depth === 0
      ? fields
          .filter(({ quick }) => quick)
          .map((definition) => ({
            definition,
            index: group.items.findIndex(
              (item) => 'field' in item && item.field === definition.key,
            ),
          }))
      : [];
  const quickIndices = new Set(quickFilters.map(({ index }) => index));

  function changeItem(index: number, item: Group['items'][number] | null) {
    const items = [...group.items];
    if (index < 0) {
      if (item === null || remaining === 0) return;
      if (remaining === 1) focusGroupControl(true);
      items.push(item);
    } else if (item === null) {
      const previous = items[index];
      if (previous) editor.remove(previous);
      items.splice(index, 1);
    } else {
      const previous = items[index];
      if (previous) {
        if (!('operator' in item && item.items.includes(previous)))
          editor.inherit(previous, item);
      }
      items[index] = item;
    }
    const next = { ...group, items };
    editor.inherit(group, next);
    onChange(next);
  }

  function lookup(
    definition: FilterField,
    index: number,
    key: string | number,
    quick = false,
  ) {
    const item = group.items[index];
    if (item && 'field' in item && isSoundProfileCondition(item))
      return (
        <div key={key} className={`${styles.branch} ${styles.conditionRow}`}>
          <SoundProfileFilterLookup
            condition={item}
            editor={editor}
            maximumLength={remainingLength + JSON.stringify(item).length}
            onChange={(next) => changeItem(index, next)}
          />
          <button
            type="button"
            className={`${actions.secondary} ${styles.clear} ${styles.wrap}`}
            aria-label="Group Sound Profile filter"
            disabled={!canAddGroup}
            onClick={() => {
              subgroupToFocus.current = index;
              changeItem(index, { operator: 'and', items: [item] });
            }}
          >
            +
          </button>
        </div>
      );
    const comparisons = filterComparisons(definition);
    return (
      <div key={key} className={`${styles.branch} ${styles.conditionRow}`}>
        {item && 'field' in item && comparisons.length > 1 && (
          <FilterSelect
            aria-label={`${definition.label} comparison`}
            value={item.comparison ?? 'eq'}
            onChange={(event) => {
              const comparison = comparisons.find(
                ([key]) => key === event.currentTarget.value,
              )?.[0];
              if (!comparison) return;
              changeItem(index, {
                ...item,
                comparison,
              });
            }}
          >
            {comparisons.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </FilterSelect>
        )}
        <FilterLookup
          definition={definition}
          value={item && 'field' in item ? item.value : null}
          onChange={(value) => {
            if (value === null && !quick) focusGroupControl();
            changeItem(
              index,
              value === null
                ? null
                : {
                    field: definition.key,
                    value,
                    ...(item && 'field' in item && item.comparison
                      ? { comparison: item.comparison }
                      : {}),
                  },
            );
          }}
        />
        {!quick && item && 'field' in item && (
          <button
            type="button"
            className={`${actions.secondary} ${styles.clear} ${styles.wrap}`}
            aria-label={`Group ${definition.label} filter`}
            title={
              remaining === 0
                ? 'Filter limit reached'
                : depth >= maxFilterDepth
                  ? 'Group depth limit reached'
                  : 'Group this filter'
            }
            disabled={!canAddGroup}
            onClick={() => {
              subgroupToFocus.current = index;
              changeItem(index, { operator: 'and', items: [item] });
            }}
          >
            +
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={styles.group}
      data-empty-subgroup={(depth > 0 && group.items.length === 0) || undefined}
      role="group"
      aria-label={depth === 0 ? label : 'Filter subgroup'}
    >
      <FilterSelect
        ref={operatorControl}
        className={styles.operator}
        aria-label="Group operator"
        value={group.operator}
        onChange={(event) => {
          const operator = event.currentTarget.value;
          if (operator === 'and' || operator === 'or') {
            const next: Group = { ...group, operator };
            editor.inherit(group, next);
            onChange(next);
          }
        }}
      >
        <option value="and">And</option>
        <option value="or">Or</option>
      </FilterSelect>
      <div className={styles.branches}>
        {quickFilters.map(({ definition, index }) =>
          index >= 0 || remaining > 0
            ? lookup(definition, index, definition.key, true)
            : null,
        )}
        {group.items.map((item, index) => {
          if (quickIndices.has(index)) return null;
          if ('operator' in item) {
            return (
              <div
                key={editor.id(item)}
                className={styles.branch}
                ref={(branch) => {
                  if (branch && subgroupToFocus.current === index) {
                    branch.querySelector('select')?.focus();
                    subgroupToFocus.current = null;
                  }
                }}
              >
                <FilterGroup
                  group={item}
                  fields={fields}
                  {...(categories ? { categories } : {})}
                  label={label}
                  remaining={remaining}
                  depth={depth + 1}
                  editor={editor}
                  remainingLength={remainingLength}
                  onChange={(nested) => changeItem(index, nested)}
                  onRemove={() => {
                    focusGroupControl();
                    changeItem(index, null);
                  }}
                />
              </div>
            );
          }
          const definition = fields.find(({ key }) => key === item.field);
          if (!definition) throw new Error('Unsupported entity filter.');
          return lookup(definition, index, editor.id(item));
        })}
        <div className={`${styles.branch} ${styles.branchActions}`}>
          <button
            ref={add}
            type="button"
            className={`${actions.secondary} ${styles.add} ${styles.trigger}`}
            aria-label="Add field"
            aria-haspopup="dialog"
            aria-expanded={adding && remaining > 0}
            title={remaining === 0 ? 'Filter limit reached' : 'Add field'}
            disabled={remaining === 0}
            onClick={() => setAdding(!adding)}
          >
            <span>+</span>
            <MdExpandMore className={styles.chevron} aria-hidden="true" />
          </button>
          {adding && remaining > 0 && (
            <FilterFieldPicker
              entries={categories ?? fields}
              allowGroup={depth < maxFilterDepth}
              trigger={add}
              onClose={closePicker}
              editor={editor}
              draftKey={`${editor.id(group)}:add`}
              maximumLength={remainingLength - (group.items.length ? 1 : 0)}
              onSelect={(condition) => {
                closePicker();
                changeItem(-1, condition);
                queueMicrotask(() => focusGroupControl(true));
              }}
              onGroup={() => {
                focusGroupControl(true);
                closePicker();
                changeItem(-1, { operator: 'and', items: [] });
              }}
            />
          )}
          {onRemove && (
            <button
              type="button"
              className={`${actions.secondary} ${styles.clear}`}
              aria-label="Remove group"
              onClick={onRemove}
            >
              <MdClose aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function FilterTreeSearch({
  state,
  fields,
  categories,
  label,
  onChange,
}: {
  state: FilterTreeState;
  fields: readonly FilterField[];
  categories?: readonly (FilterCategory | FilterField)[];
  label: string;
  onChange: (group: Group) => void;
}) {
  const [editor] = useState(createFilterEditorState);
  const [previous, setPrevious] = useState<Group | undefined>();
  if ('group' in state && previous !== state.group) {
    if (
      previous &&
      serializeFilterTree(previous) === serializeFilterTree(state.group)
    )
      editor.restore(previous, state.group);
    setPrevious(state.group);
  }
  if ('error' in state) {
    return (
      <div>
        <p className={styles.error} role="alert">
          {state.error}
        </p>
        <button
          type="button"
          className={`${actions.secondary} ${styles.reset}`}
          onClick={() => onChange({ operator: 'and', items: [] })}
        >
          Clear filters
        </button>
      </div>
    );
  }
  const { group } = state;
  return (
    <FilterGroup
      group={group}
      fields={fields}
      {...(categories ? { categories } : {})}
      label={label}
      remaining={maxFilterItems - countFilterItems(group)}
      editor={editor}
      remainingLength={maxFilterLength - JSON.stringify(group).length}
      onChange={onChange}
    />
  );
}
