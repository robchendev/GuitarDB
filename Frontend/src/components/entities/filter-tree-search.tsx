import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import { filterGroupLabels } from '@/config/filter-match-labels';
import { booleanFilter } from './filter-options';
import { fieldsetContext, isScopedFilter } from '@/lib/entities/scoped-filter';
import {
  countFilterItems,
  filterComparisons,
  maxFilterDepth,
  maxFilterItems,
  readFilterTree,
  type FilterTreeState,
  serializeFilterTree,
} from '@/lib/entities/filter-tree';
import {
  fixedChoiceCondition,
  readFixedChoices,
} from '@/lib/entities/fixed-choice-filter';
import { isSoundProfileCondition } from '@/lib/sound-profile/filter';
import type {
  FilterField,
  FilterCategory,
  FilterGroup as Group,
  FilterContext,
  FilterContexts,
} from '@/types/entity-filters';

import { FilterLookup } from './filter-lookup';
import { FilterFieldPicker } from './filter-field-picker';
import styles from './filter-tree-search.module.css';
import {
  createFilterEditorState,
  type FilterEditorState,
} from './filter-editor-state';
import { SoundProfileFilterLookup } from './sound-profile-filter-lookup';
import { FixedChoiceFilter } from './fixed-choice-filter';
import { FilterSelect } from './filter-select';
import { FilterNodeActions, type FilterActions } from './filter-node-actions';

function FilterGroup({
  group,
  fields: parentFields,
  categories: parentCategories,
  label: parentLabel,
  remaining,
  depth = 0,
  onChange,
  onRemove,
  editor,
  context: parentContext,
  contexts,
  header,
  implicit: named = false,
  onLift,
  nodeActions,
}: {
  group: Group;
  fields: readonly FilterField[];
  categories?: readonly (FilterCategory | FilterField)[];
  label: string;
  remaining: number;
  depth?: number;
  onChange: (group: Group, popup?: boolean) => string | null;
  onRemove?: () => void;
  editor: FilterEditorState;
  context?: FilterContext;
  contexts?: FilterContexts;
  header?: ReactNode;
  implicit?: boolean;
  onLift?: (index: number) => string | null;
  nodeActions?: FilterActions;
}) {
  const fieldset = group.fieldset
    ? fieldsetContext(parentContext, group.fieldset)
    : undefined;
  const fieldsetDefinition = group.fieldset
    ? parentContext?.fieldsets[group.fieldset]
    : undefined;
  const context = fieldset ?? parentContext;
  const fields = fieldset?.fields ?? parentFields;
  const categories = fieldset ? fieldset.categories : parentCategories;
  const label = fieldset?.label ?? parentLabel;
  const fieldsetField = useMemo(
    () =>
      group.fieldset && fieldsetDefinition
        ? booleanFilter(group.fieldset, label, fieldsetDefinition.matchLabels)
        : undefined,
    [group.fieldset, label, fieldsetDefinition],
  );
  const implicit = named || !!fieldset;
  const add = useRef<HTMLButtonElement>(null);
  const operatorControl = useRef<HTMLSelectElement>(null);
  const subgroupToFocus = useRef<number | null>(null);
  const nodeToFocus = useRef<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [choiceIds, setChoiceIds] = useState(new Map<string, string>());
  const canAddGroup = depth < maxFilterDepth && remaining > 0;
  const focusGroupControl = useCallback(
    (adding = false) => {
      const enabledAdd = remaining > (adding ? 1 : 0);
      (enabledAdd ? add.current : operatorControl.current)?.focus();
    },
    [remaining],
  );
  const closePicker = useCallback(() => {
    setAdding(false);
    setChoiceIds(new Map());
  }, [setAdding, setChoiceIds]);

  const quickFilters =
    depth === 0
      ? fields
          .filter(({ quick }) => quick)
          .map((definition) => ({
            definition,
            index: group.items.findIndex(
              (item) =>
                readFixedChoices(item, definition) ||
                ('field' in item &&
                  !isScopedFilter(item) &&
                  item.field === definition.key),
            ),
          }))
      : [];
  const quickIndices = new Set(quickFilters.map(({ index }) => index));

  function changeItem(
    index: number,
    item: Group['items'][number] | null,
    popup = false,
  ) {
    const items = [...group.items];
    if (index < 0) {
      if (item === null) return null;
      if (
        remaining === 1 &&
        !fields.some((field) => readFixedChoices(item, field))
      )
        focusGroupControl(true);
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
    return onChange(next, popup);
  }

  function lookup(
    definition: FilterField,
    index: number,
    key: string | number,
    quick = false,
  ) {
    const item = group.items[index];
    const choices = item
      ? readFixedChoices(item, definition)
      : definition.fixedChoices
        ? { values: [], excluded: false }
        : undefined;
    const profile =
      item && 'field' in item && isSoundProfileCondition(item)
        ? item
        : undefined;
    const scalar =
      item &&
      'field' in item &&
      !isSoundProfileCondition(item) &&
      !isScopedFilter(item)
        ? item
        : undefined;
    const comparisons = profile ? [] : filterComparisons(definition);
    const operations = item ? actionsFor(index) : undefined;
    const actionProps = operations ? { actions: operations } : {};
    const control = choices ? (
      <FixedChoiceFilter
        definition={definition}
        selection={choices}
        {...actionProps}
        onChange={(selection) => {
          const next = fixedChoiceCondition(definition, selection);
          if (!next) focusGroupControl();
          return changeItem(index, next, true);
        }}
      />
    ) : definition.valueType === 'boolean' ? (
      <FixedChoiceFilter
        definition={definition}
        {...actionProps}
        selection={{ values: scalar ? [scalar.value] : [], excluded: false }}
        onChange={(selection) => {
          const value = selection.values[0];
          if (value === undefined && !quick) focusGroupControl();
          return changeItem(
            index,
            value === undefined ? null : { field: definition.key, value },
            true,
          );
        }}
      />
    ) : profile ? (
      <SoundProfileFilterLookup
        definition={definition}
        condition={profile}
        editor={editor}
        {...actionProps}
        onChange={(next) => changeItem(index, next, true)}
      />
    ) : (
      <FilterLookup
        definition={definition}
        {...actionProps}
        value={scalar?.value ?? null}
        comparison={scalar?.comparison ?? 'eq'}
        onChange={(value, comparison) => {
          if (value === null && !quick) focusGroupControl();
          const operation = comparison ?? scalar?.comparison;
          changeItem(
            index,
            value === null
              ? null
              : {
                  field: definition.key,
                  value,
                  ...(operation ? { comparison: operation } : {}),
                },
          );
        }}
      />
    );
    return (
      <div
        key={key}
        className={`${styles.branch} ${styles.conditionRow}`}
        ref={(branch) => focusNode(branch, index)}
      >
        <div className={styles.group} data-selected={!!item || undefined}>
          <strong className={styles.contextLabel} hidden={!item}>
            {definition.label}
          </strong>
          <div className={styles.branches}>
            <div className={`${styles.branch} ${styles.conditionRow}`}>
              {!choices &&
                scalar &&
                comparisons.length > 1 &&
                (definition.valueType === 'number' ||
                  definition.valueType === 'integer') && (
                  <FilterSelect
                    aria-label={`${definition.label} comparison`}
                    value={scalar.comparison ?? 'eq'}
                    onChange={(event) => {
                      const comparison = comparisons.find(
                        ([key]) => key === event.currentTarget.value,
                      )?.[0];
                      if (!comparison) return;
                      changeItem(index, {
                        ...scalar,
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
              {control}
              {operations &&
                (definition.valueType === 'number' ||
                  definition.valueType === 'integer' ||
                  definition.valueType === 'date') && (
                  <FilterNodeActions
                    label={definition.label}
                    actions={operations}
                    onResult={setActionError}
                  />
                )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  function focusNode(branch: HTMLDivElement | null, index: number) {
    if (branch && nodeToFocus.current === index) {
      branch.querySelector<HTMLElement>('button,input,select')?.focus();
      nodeToFocus.current = null;
    }
  }

  function liftItem(wrapperIndex: number, childIndex: number) {
    const wrapper = group.items[wrapperIndex];
    if (!wrapper || !('operator' in wrapper) || wrapper.fieldset)
      throw new Error('Unsupported filter wrapper.');
    const child = wrapper.items[childIndex];
    if (!child) throw new Error('Missing wrapped filter.');
    const items = [...group.items];
    if (wrapper.items.length === 1) items.splice(wrapperIndex, 1, child);
    else {
      const nextWrapper = {
        ...wrapper,
        items: wrapper.items.filter((_, index) => index !== childIndex),
      };
      editor.inherit(wrapper, nextWrapper);
      items.splice(wrapperIndex, 1, nextWrapper, child);
    }
    const next = { ...group, items };
    editor.inherit(group, next);
    const error = onChange(next, true);
    if (!error) {
      if (wrapper.items.length === 1) editor.forget(wrapper);
      nodeToFocus.current = wrapperIndex + (wrapper.items.length === 1 ? 0 : 1);
    }
    return error;
  }

  function actionsFor(index: number): FilterActions {
    return {
      canWrap: canAddGroup,
      remove: () => {
        const error = changeItem(index, null, true);
        if (!error) queueMicrotask(() => add.current?.focus());
        return error;
      },
      wrap: () => {
        const item = group.items[index];
        if (!item) throw new Error('Missing filter to group.');
        const error = changeItem(
          index,
          { operator: group.operator === 'and' ? 'or' : 'and', items: [item] },
          true,
        );
        if (!error) subgroupToFocus.current = index;
        return error;
      },
      ...(onLift ? { unwrap: () => onLift(index) } : {}),
    };
  }

  const operatorSelect = (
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
      <option value="and">{filterGroupLabels.and}</option>
      <option value="or">{filterGroupLabels.or}</option>
    </FilterSelect>
  );
  return (
    <div
      className={styles.group}
      data-empty-subgroup={(depth > 0 && group.items.length === 0) || undefined}
      role="group"
      aria-label={depth === 0 || implicit ? label : 'Filter subgroup'}
    >
      {header ??
        (group.fieldset ? (
          <div className={styles.pickerHeader}>
            {fieldsetField && (
              <FixedChoiceFilter
                definition={fieldsetField}
                selection={{ values: [!group.excluded], excluded: false }}
                clearable={false}
                onChange={(selection) => {
                  const next = { ...group };
                  if (selection.values[0]) delete next.excluded;
                  else next.excluded = true;
                  editor.inherit(group, next);
                  return onChange(next, true);
                }}
              />
            )}
            {nodeActions && (
              <FilterNodeActions
                label={label}
                actions={nodeActions}
                onResult={setActionError}
              />
            )}
          </div>
        ) : null)}
      {!implicit && operatorSelect}
      <div
        className={`${styles.branches} ${implicit ? styles.inlineBranches : ''}`}
      >
        {implicit && group.items.length > 1 && (
          <span className={`${styles.branch} ${styles.branchActions}`}>
            {operatorSelect}
          </span>
        )}
        {quickFilters.map(({ definition, index }) =>
          index >= 0 || remaining > 0
            ? lookup(definition, index, definition.key, true)
            : null,
        )}
        {group.items.map((item, index) => {
          if (quickIndices.has(index)) return null;
          if (isScopedFilter(item)) {
            const definition = fields.find(({ key }) => key === item.field);
            const scope = context?.scopes[item.field];
            const target = scope && contexts?.[scope.context];
            if (!definition || !scope || !target)
              throw new Error('Unsupported related filter context.');
            return (
              <div
                key={editor.id(item)}
                className={`${styles.branch} ${styles.nestedBranch}`}
                ref={(branch) => focusNode(branch, index)}
              >
                <FilterGroup
                  group={item.value}
                  fields={target.fields}
                  {...(target.categories
                    ? { categories: target.categories }
                    : {})}
                  label={definition.label}
                  remaining={remaining}
                  depth={depth + 1}
                  editor={editor}
                  context={target}
                  {...(contexts ? { contexts } : {})}
                  implicit
                  header={
                    <FixedChoiceFilter
                      definition={booleanFilter(
                        definition.key,
                        definition.label,
                        scope.matchLabels,
                      )}
                      selection={{
                        values: [item.comparison !== 'ne'],
                        excluded: false,
                      }}
                      actions={actionsFor(index)}
                      onChange={(selection) => {
                        const value = selection.values[0];
                        return value === undefined
                          ? actionsFor(index).remove()
                          : changeItem(
                              index,
                              { ...item, comparison: value ? 'eq' : 'ne' },
                              true,
                            );
                      }}
                    />
                  }
                  onChange={(value, popup) =>
                    changeItem(index, { ...item, value }, popup)
                  }
                />
              </div>
            );
          }
          if ('operator' in item) {
            const definition = fields.find((field) =>
              readFixedChoices(item, field),
            );
            if (definition) return lookup(definition, index, editor.id(item));
            return (
              <div
                key={editor.id(item)}
                className={`${styles.branch} ${styles.nestedBranch}`}
                ref={(branch) => {
                  focusNode(branch, index);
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
                  {...(context ? { context } : {})}
                  {...(contexts ? { contexts } : {})}
                  {...(item.fieldset
                    ? { nodeActions: actionsFor(index) }
                    : {
                        onLift: (childIndex: number) =>
                          liftItem(index, childIndex),
                      })}
                  onChange={(nested, popup) => changeItem(index, nested, popup)}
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
            onClick={() => {
              setChoiceIds(new Map());
              setAdding(!adding);
            }}
          >
            <span>+</span>
            <MdExpandMore className={styles.chevron} aria-hidden="true" />
          </button>
          {adding && (remaining > 0 || choiceIds.size > 0) && (
            <FilterFieldPicker
              entries={categories ?? fields}
              allowGroup={depth < maxFilterDepth}
              trigger={add}
              onClose={closePicker}
              editor={editor}
              {...(context ? { context } : {})}
              {...(contexts ? { contexts } : {})}
              draftKey={`${editor.id(group)}:add`}
              choiceItems={group.items.filter((item) =>
                Array.from(choiceIds.values()).includes(editor.id(item)),
              )}
              onChoiceChange={(key, condition) => {
                const index = group.items.findIndex(
                  (item) => editor.id(item) === choiceIds.get(key),
                );
                const error = changeItem(index, condition, true);
                if (!error) {
                  const nextIds = new Map(choiceIds);
                  if (condition) nextIds.set(key, editor.id(condition));
                  else nextIds.delete(key);
                  setChoiceIds(nextIds);
                }
                return error;
              }}
              onSelect={(condition) => {
                const key =
                  'operator' in condition
                    ? condition.fieldset
                    : condition.field;
                const index = group.items.findIndex(
                  (item) => !!key && editor.id(item) === choiceIds.get(key),
                );
                const error = changeItem(index, condition, true);
                if (!error) {
                  closePicker();
                  queueMicrotask(() => focusGroupControl(true));
                }
                return error;
              }}
              onGroup={() => {
                focusGroupControl(true);
                closePicker();
                changeItem(-1, { operator: 'and', items: [] });
              }}
            />
          )}
          {onRemove && !nodeActions && (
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
        {actionError && (
          <p className={styles.error} role="alert">
            {actionError}
          </p>
        )}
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
  context,
  contexts,
}: {
  state: FilterTreeState;
  fields: readonly FilterField[];
  categories?: readonly (FilterCategory | FilterField)[];
  label: string;
  onChange: (group: Group) => void;
  context?: FilterContext;
  contexts?: FilterContexts;
}) {
  const [editor] = useState(createFilterEditorState);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [previous, setPrevious] = useState<Group | undefined>();
  if ('group' in state && previous !== state.group) {
    setValidationError(null);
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
    <>
      {validationError && (
        <p className={styles.error} role="alert">
          {validationError}
        </p>
      )}
      <FilterGroup
        group={group}
        fields={fields}
        {...(categories ? { categories } : {})}
        label={label}
        remaining={maxFilterItems - countFilterItems(group)}
        editor={editor}
        {...(context ? { context } : {})}
        {...(contexts ? { contexts } : {})}
        onChange={(next, popup) => {
          const encoded = serializeFilterTree(next);
          const validation = readFilterTree(
            new URLSearchParams(encoded ? { filters: encoded } : {}),
            fields,
            label,
            context,
            contexts,
          );
          const error =
            countFilterItems(next) > maxFilterItems
              ? 'Filter limit reached'
              : 'error' in validation
                ? validation.error
                : null;
          setValidationError(popup ? null : error);
          if (error) return error;
          onChange(next);
          return null;
        }}
      />
    </>
  );
}
