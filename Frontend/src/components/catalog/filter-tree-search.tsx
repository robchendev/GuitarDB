import { useCallback, useRef, useState, type ComponentProps } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import { usePagination } from '@/hooks/use-pagination';

import {
  countFilterItems,
  maxFilterDepth,
  maxFilterItems,
  serializeFilterTree,
  type FilterTreeState,
} from '@/lib/catalog/filter-tree';
import type {
  FilterField,
  FilterGroup as Group,
} from '@/types/catalog-filters';

import { FilterLookup } from './filter-lookup';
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
  label,
  remaining,
  depth = 0,
  onChange,
  onRemove,
}: {
  group: Group;
  fields: readonly FilterField[];
  label: string;
  remaining: number;
  depth?: number;
  onChange: (group: Group) => void;
  onRemove?: () => void;
}) {
  const add = useRef<HTMLSelectElement>(null);
  const operatorControl = useRef<HTMLSelectElement>(null);
  const [pending, setPending] = useState<FilterField | null>(null);
  const focusGroupControl = useCallback(
    (adding = false) => {
      const enabledAdd = remaining > (adding ? 1 : 0);
      (enabledAdd ? add.current : operatorControl.current)?.focus();
    },
    [remaining],
  );
  const dismissPending = useCallback(
    (restoreFocus: boolean) => {
      if (restoreFocus) focusGroupControl();
      setPending(null);
    },
    [focusGroupControl],
  );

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
      <div key={key} className={styles.branch}>
        <FilterLookup
          definition={definition}
          value={item && 'field' in item ? item.value : null}
          onChange={(value) => {
            if (value === null && typeof key === 'number') focusGroupControl();
            changeItem(
              index,
              value === null ? null : { field: definition.key, value },
            );
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={styles.group}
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
              <div key={index} className={styles.branch}>
                <FilterGroup
                  group={item}
                  fields={fields}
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
          if (!definition) throw new Error('Unsupported catalog filter.');
          return lookup(definition, index, index);
        })}
        {pending && remaining > 0 && (
          <div className={styles.branch}>
            <FilterLookup
              key={`pending-${pending.key}`}
              definition={pending}
              value={null}
              onDismiss={dismissPending}
              onChange={(value) => {
                if (value !== null)
                  changeItem(-1, { field: pending.key, value });
              }}
            />
          </div>
        )}
        <div className={`${styles.branch} ${styles.branchActions}`}>
          <FilterSelect
            ref={add}
            className={styles.add}
            aria-label="Add filter or group"
            title={
              remaining === 0 ? 'Filter limit reached' : 'Add filter or group'
            }
            value=""
            disabled={remaining === 0}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === 'group' && depth < maxFilterDepth) {
                setPending(null);
                changeItem(-1, { operator: 'and', items: [] });
              } else {
                setPending(fields.find(({ key }) => key === value) ?? null);
              }
            }}
          >
            <option value="" disabled>
              +
            </option>
            {fields.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
            {depth < maxFilterDepth && (
              <option value="group">And/Or group</option>
            )}
          </FilterSelect>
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
  label,
}: {
  state: FilterTreeState;
  fields: readonly FilterField[];
  label: string;
}) {
  const { update } = usePagination();
  if ('error' in state) {
    return (
      <div>
        <p className={styles.error} role="alert">
          {state.error}
        </p>
        <button
          type="button"
          className={`${actions.secondary} ${styles.reset}`}
          onClick={() => update({ filters: '' }, true)}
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
      label={label}
      remaining={maxFilterItems - countFilterItems(group)}
      onChange={(next) => update({ filters: serializeFilterTree(next) }, true)}
    />
  );
}
