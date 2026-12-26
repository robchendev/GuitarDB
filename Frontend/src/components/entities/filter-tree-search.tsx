import { useCallback, useRef, useState, type ComponentProps } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import {
  countFilterItems,
  filterComparisons,
  maxFilterDepth,
  maxFilterItems,
  type FilterTreeState,
} from '@/lib/entities/filter-tree';
import type {
  FilterField,
  FilterCategory,
  FilterGroup as Group,
} from '@/types/entity-filters';

import { FilterLookup } from './filter-lookup';
import { FilterFieldPicker } from './filter-field-picker';
import styles from './filter-tree-search.module.css';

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
}: {
  group: Group;
  fields: readonly FilterField[];
  categories?: readonly (FilterCategory | FilterField)[];
  label: string;
  remaining: number;
  depth?: number;
  onChange: (group: Group) => void;
  onRemove?: () => void;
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
      items.splice(index, 1);
    } else {
      items[index] = item;
    }
    onChange({ ...group, items });
  }

  function lookup(
    definition: FilterField,
    index: number,
    key: string | number,
  ) {
    const item = group.items[index];
    return (
      <div key={key} className={`${styles.branch} ${styles.conditionRow}`}>
        {item && 'field' in item && definition.valueType !== 'date' && (
          <FilterSelect
            aria-label={`${definition.label} comparison`}
            value={item.comparison ?? 'eq'}
            onChange={(event) => {
              const comparison = filterComparisons(definition).find(
                ([key]) => key === event.currentTarget.value,
              )?.[0];
              if (!comparison) return;
              changeItem(index, {
                ...item,
                comparison,
                value:
                  comparison === 'isNull' || comparison === 'isNotNull'
                    ? null
                    : item.value,
              });
            }}
          >
            {filterComparisons(definition)
              .filter(
                ([key]) =>
                  item.value !== null ||
                  key === 'isNull' ||
                  key === 'isNotNull',
              )
              .map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
          </FilterSelect>
        )}
        {item &&
        'field' in item &&
        (item.comparison === 'isNull' || item.comparison === 'isNotNull') ? (
          <>
            <span>{definition.label}</span>
            <button
              type="button"
              className={actions.secondary}
              aria-label={`Remove ${definition.label} filter`}
              onClick={() => {
                focusGroupControl();
                changeItem(index, null);
              }}
            >
              <MdClose aria-hidden="true" />
            </button>
          </>
        ) : (
          <FilterLookup
            definition={definition}
            value={item && 'field' in item ? item.value : null}
            onChange={(value) => {
              if (value === null && typeof key === 'number')
                focusGroupControl();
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
        )}
        {typeof key === 'number' && item && 'field' in item && (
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
          if (operator === 'and' || operator === 'or')
            onChange({ ...group, operator });
        }}
      >
        <option value="and">And</option>
        <option value="or">Or</option>
      </FilterSelect>
      <div className={styles.branches}>
        {quickFilters.map(({ definition, index }) =>
          index >= 0 || remaining > 0
            ? lookup(definition, index, definition.key)
            : null,
        )}
        {group.items.map((item, index) => {
          if (quickIndices.has(index)) return null;
          if ('operator' in item) {
            return (
              <div
                key={index}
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
          return lookup(definition, index, index);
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
              onSelect={(condition) => {
                focusGroupControl(true);
                closePicker();
                changeItem(-1, condition);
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
      onChange={onChange}
    />
  );
}
