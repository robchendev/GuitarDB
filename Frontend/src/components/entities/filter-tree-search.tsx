import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { MdChevronRight, MdClose, MdExpandMore } from 'react-icons/md';

import actions from '@/components/ui/actions.module.css';
import { SoundProfileFilterEditor } from '@/components/sound-profile/sound-profile-filter-editor';
import { filterGroupLabels } from '@/config/filter-match-labels';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import {
  fixedChoiceCondition,
  readFixedChoices,
  supportsChoiceSelection,
  supportsAllChoices,
  type FixedChoiceSelection,
} from '@/lib/entities/fixed-choice-filter';
import { fieldsetContext } from '@/lib/entities/scoped-filter';
import {
  maxFilterDepth,
  maxFilterItems,
  readFilterTree,
  serializeFilterTree,
  type FilterTreeState,
} from '@/lib/entities/filter-tree';
import { isSoundProfileCondition } from '@/lib/sound-profile/filter';
import type {
  FilterContext,
  FilterField,
  FilterGroup,
  FilterTreeConfig,
  ScalarFilterCondition,
} from '@/types/entity-filters';

import {
  countEditorItems,
  createFilterEditorState,
  editorDepth,
  editorGroupNesting,
  scalarDraftError,
  hasNamedFieldValue,
  isNumericField,
  projectFilterGroup,
  isScalarCondition,
  type FilterEditorField,
  type FilterEditorGroup,
  type FilterEditorNode,
  type FilterEditorScope,
} from './filter-editor-state';
import { FilterFieldControl } from './filter-field-control';
import {
  FilterFieldPicker,
  type FilterCreationFrame,
  type FilterNavigation,
} from './filter-field-picker';
import { FilterScalarEditor } from './filter-scalar-editor';
import { FilterMatchChoices } from './filter-match-choices';
import type { FilterMatchView } from './filter-match-menu';
import { FilterNodeActions, type FilterActions } from './filter-node-actions';
import { FilterSelect } from './filter-select';
import { FilterChoiceEditor } from './filter-choice-editor';
import styles from './filter-tree-search.module.css';

type Popup = {
  owner: string;
  view: 'add' | 'field';
  anchor: 'add' | 'field' | 'name';
  section: FilterMatchView;
  creation: boolean;
  navigation?: { owner: string; path: readonly FilterNavigation[] };
  comparisonGroup?: string;
};
type Location = {
  node: FilterEditorNode;
  parent: FilterEditorGroup | null;
  context: FilterContext;
  depth: number;
  definition?: FilterField;
};

function SearchEditor({
  group: source,
  config,
  label,
  onChange,
}: {
  group: FilterGroup;
  config: FilterTreeConfig;
  label: string;
  onChange: (group: FilterGroup, error: string | null) => void;
}) {
  const [editor] = useState(createFilterEditorState);
  const [root, setRoot] = useState(() => editor.read(source, config));
  const [previous, setPrevious] = useState(source);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { anchors } = editor;
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  if (previous !== source) {
    setPrevious(source);
    if (
      serializeFilterTree(projectFilterGroup(root)) !==
      serializeFilterTree(source)
    ) {
      setRoot(editor.read(source, config));
      setPopup(null);
    }
  }
  const locations = new Map<string, Location>();
  function index(
    node: FilterEditorNode,
    parent: FilterEditorGroup | null,
    context: FilterContext,
    depth: number,
  ) {
    const definition =
      node.kind !== 'group'
        ? context.fields.find((field) => field.key === node.field)
        : context.fields.find((field) => field.key === node.numericField);
    locations.set(editor.id(node), {
      node,
      parent,
      context,
      depth,
      ...(definition ? { definition } : {}),
    });
    if (node.kind === 'scope') {
      const scope = context.scopes[node.field];
      const target = scope && config.contexts[scope.context];
      if (!target) throw new Error('Unsupported related filter context.');
      index(node.value, null, target, depth);
    } else if (node.kind === 'group') {
      const current = node.fieldset
        ? fieldsetContext(context, node.fieldset)
        : context;
      node.items.forEach((child) =>
        index(child, node, current, depth + editorGroupNesting(node)),
      );
    }
  }
  index(root, null, config.root, 0);
  const active = popup ? locations.get(popup.owner) : undefined;
  const popupOwner = popup?.owner;
  const popupView = popup?.view;
  const popupOpen = popup !== null;
  useLayoutEffect(() => {
    if (!popupOpen) return;
    const mobile = window.matchMedia('(width <= 48rem)');
    let restore: (() => void) | undefined;
    function sync() {
      if (!mobile.matches) {
        restore?.();
        restore = undefined;
        return;
      }
      if (restore) return;
      const body = document.body;
      const html = document.documentElement;
      const { position, top, width } = body.style;
      const { overflow } = html.style;
      const { scrollX, scrollY } = window;
      body.style.position = 'fixed';
      body.style.top = `-${scrollY}px`;
      body.style.width = '100%';
      html.style.overflow = 'hidden';
      restore = () => {
        body.style.position = position;
        body.style.top = top;
        body.style.width = width;
        html.style.overflow = overflow;
        window.scrollTo(scrollX, scrollY);
      };
    }
    sync();
    mobile.addEventListener('change', sync);
    return () => {
      mobile.removeEventListener('change', sync);
      restore?.();
    };
  }, [popupOpen]);
  const activeGroup = active?.node.kind === 'group' ? active.node : undefined;
  const navigation = popup?.navigation;
  function numericOwner(node: FilterEditorNode) {
    let current: FilterEditorNode | null = node;
    while (current) {
      if (current.kind === 'group' && current.numericField) return current;
      current = locations.get(editor.id(current))?.parent ?? null;
    }
    return undefined;
  }
  const ownerLabel =
    active?.node.kind === 'group' && active.node.fieldset
      ? active.context.fieldsets[active.node.fieldset]?.label
      : active?.node.kind === 'field' && numericOwner(active.node)
        ? `${active.definition?.label} comparison`
        : (active?.definition?.label ??
          (active?.node.kind === 'group' ? 'Filter subgroup' : undefined));
  const profile = active?.definition?.valueType === 'soundProfile';
  useLayoutEffect(() => {
    if (!popup || !panel.current) return;
    const viewport = window.visualViewport;
    const position = () => {
      const anchor = anchors.get(`${popup.anchor}:${popup.owner}`);
      const element = panel.current;
      if (!anchor || !element) return;
      const rect = anchor.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const height = viewport?.height ?? window.innerHeight;
      const inset = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      element.style.setProperty('--picker-viewport-top', `${top}px`);
      element.style.setProperty('--picker-viewport-height', `${height}px`);
      const above = rect.top - top,
        below = top + height - rect.bottom;
      const useAbove = above > below;
      const space = Math.max(above, below) - inset;
      element.style.setProperty(
        '--picker-panel-space',
        `${Math.max(0, space)}px`,
      );
      element.style.setProperty(
        '--popup-left',
        `${Math.max(inset, Math.min(rect.left, window.innerWidth - element.offsetWidth - inset))}px`,
      );
      element.style.setProperty(
        '--popup-top',
        `${Math.max(
          top + inset,
          Math.min(
            useAbove ? rect.top - element.offsetHeight - 4 : rect.bottom + 4,
            top + height - element.offsetHeight - inset,
          ),
        )}px`,
      );
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(panel.current);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
    };
  }, [popup, root, profile, anchors]);
  useLayoutEffect(() => {
    if (popupOwner)
      (
        [
          ...(panel.current?.querySelectorAll<HTMLElement>(
            'input[type=search],input:not([type=hidden]),button[data-key],button[aria-checked="true"]',
          ) ?? []),
        ].find((element) => !element.closest('[hidden]')) ?? panel.current
      )?.focus();
  }, [popupOwner, popupView]);

  function anchor(id: string) {
    return (element: HTMLElement | null) => {
      if (element) anchors.set(id, element);
      else anchors.delete(id);
    };
  }
  function close() {
    if (popup) anchors.get(`${popup.anchor}:${popup.owner}`)?.focus();
    setPopup(null);
    setActionError(null);
  }
  useEffect(() => {
    if (!popup) return;
    const activePopup = popup;
    function dismissOutside(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      const inside = [
        panel.current,
        anchors.get(`${activePopup.anchor}:${activePopup.owner}`),
        anchors.get(`control:${activePopup.owner}`),
        ...(activePopup.navigation
          ? [anchors.get(`add:${activePopup.navigation.owner}`)]
          : []),
        ...(activePopup.comparisonGroup
          ? [anchors.get(`add:${activePopup.comparisonGroup}`)]
          : []),
      ];
      if (inside.some((element) => element?.contains(target))) return;
      setPopup(null);
      setActionError(null);
    }
    document.addEventListener('pointerdown', dismissOutside, true);
    return () =>
      document.removeEventListener('pointerdown', dismissOutside, true);
  }, [popup, anchors]);
  function finishSelection(error: string | null) {
    if (!error) close();
    return error;
  }
  function open(
    owner: FilterEditorNode,
    view: Popup['view'],
    creation = false,
    section: FilterMatchView = 'values',
    slot: 'field' | 'name' = 'field',
  ) {
    const id = editor.id(owner);
    const activeAnchor = view === 'add' ? 'add' : slot;
    if (
      popup &&
      ((popup.owner === id && popup.view === view) ||
        (popup.navigation?.owner === id && view === 'add'))
    ) {
      if (
        popup.owner === id &&
        popup.view === view &&
        (popup.section !== section || popup.anchor !== activeAnchor)
      ) {
        setPopup({ ...popup, section, anchor: activeAnchor });
        queueMicrotask(() => {
          panel.current
            ?.querySelector<HTMLElement>(
              section === 'matching'
                ? 'button[aria-checked="true"]'
                : 'input:not([type=hidden])',
            )
            ?.focus();
        });
        return;
      }
      panel.current?.focus();
      return;
    }
    setActionError(null);
    setPopup({ owner: id, view, creation, section, anchor: activeAnchor });
  }
  function replace(
    group: FilterEditorGroup,
    target: FilterEditorNode,
    next: FilterEditorNode | null,
  ): FilterEditorGroup {
    if (group === target && next?.kind === 'group') return next;
    const result = {
      ...group,
      items: group.items.flatMap<FilterEditorNode>((node) => {
        if (node === target) return next ? [next] : [];
        if (node.kind === 'group') return [replace(node, target, next)];
        if (node.kind === 'scope') {
          const result = { ...node, value: replace(node.value, target, next) };
          editor.inherit(node, result);
          return [result];
        }
        return [node];
      }),
    };
    editor.inherit(group, result);
    return result;
  }
  function commit(next: FilterEditorGroup) {
    next = editor.normalize(next, config);
    const projected = projectFilterGroup(next);
    if (countEditorItems(next) > maxFilterItems) return 'Filter limit reached';
    if (editorDepth(next) > maxFilterDepth)
      return 'The filters in this URL are invalid.';
    const encoded = serializeFilterTree(projected);
    const validation = readFilterTree(
      new URLSearchParams(encoded ? { filters: encoded } : {}),
      config.root.fields,
      label,
      config.root,
      config.contexts,
    );
    if ('error' in validation) return validation.error;
    setRoot(next);
    if (
      serializeFilterTree(projected) !==
        serializeFilterTree(projectFilterGroup(root)) ||
      scalarDraftError(next) !== scalarDraftError(root)
    )
      onChange(projected, scalarDraftError(next));
    return null;
  }
  function update(node: FilterEditorNode, next: FilterEditorNode) {
    editor.inherit(node, next);
    return commit(
      node === root && next.kind === 'group' ? next : replace(root, node, next),
    );
  }
  function changeField(
    node: FilterEditorField,
    condition: FilterGroup['items'][number] | null,
  ) {
    return update(node, { ...node, condition });
  }
  function choiceSelection(node: FilterEditorField, definition: FilterField) {
    const selection = node.condition
      ? readFixedChoices(node.condition, definition)
      : undefined;
    const boolean =
      definition.valueType === 'boolean' &&
      node.condition &&
      'field' in node.condition &&
      typeof node.condition.value === 'boolean'
        ? node.condition.value
        : undefined;
    return {
      values: selection?.values ?? (boolean === undefined ? [] : [boolean]),
      excluded: node.match
        ? node.match === 'ne'
        : (selection?.excluded ?? false),
      ...(supportsAllChoices(definition)
        ? {
            operator: node.match
              ? node.match === 'and'
                ? ('and' as const)
                : ('or' as const)
              : (selection?.operator ?? definition.choiceOperator ?? 'or'),
          }
        : {}),
    };
  }
  function changeChoice(
    node: FilterEditorField,
    definition: FilterField,
    selection: FixedChoiceSelection,
  ) {
    return update(node, {
      ...node,
      match: selection.excluded
        ? 'ne'
        : selection.operator === 'and'
          ? 'and'
          : 'eq',
      condition:
        definition.valueType === 'boolean'
          ? { field: node.field, value: selection.values[0] === true }
          : fixedChoiceCondition(definition, selection),
    });
  }
  function hasOtherComparison(
    group: FilterEditorGroup,
    removed: FilterEditorNode,
  ): boolean {
    return group.items.some(
      (child) =>
        child !== removed &&
        (child.kind === 'field' ||
          (child.kind === 'group' && hasOtherComparison(child, removed))),
    );
  }
  function remove(node: FilterEditorNode) {
    const owner = numericOwner(node);
    if (owner && owner !== node && !hasOtherComparison(owner, node))
      node = owner;
    const location = locations.get(editor.id(node));
    const parent = location?.parent;
    if (!parent) return null;
    const error =
      node.kind === 'field' && node.quick
        ? changeField(node, null)
        : commit(replace(root, node, null));
    if (!error) {
      if (!(node.kind === 'field' && node.quick)) editor.remove(node);
      setPopup(null);
      queueMicrotask(() =>
        anchors
          .get(
            node.kind === 'field' && node.quick
              ? `field:${editor.id(node)}`
              : `add:${editor.id(parent)}`,
          )
          ?.focus(),
      );
    }
    return error;
  }
  function operations(node: FilterEditorNode): FilterActions {
    const location = locations.get(editor.id(node));
    const parent = location?.parent;
    const wrapperLocation = parent && locations.get(editor.id(parent));
    const outer = wrapperLocation?.parent;
    return {
      canWrap: !!parent && countEditorItems(root) < maxFilterItems,
      remove: () => remove(node),
      wrap: () => {
        if (!parent) return null;
        const wrapper: FilterEditorGroup = {
          kind: 'group',
          operator: parent.operator === 'and' ? 'or' : 'and',
          items: [node],
        };
        const error = commit(replace(root, node, wrapper));
        if (!error) {
          close();
          queueMicrotask(() =>
            anchors.get(`operator:${editor.id(wrapper)}`)?.focus(),
          );
        }
        return error;
      },
      ...(parent &&
      parent !== root &&
      !parent.fieldset &&
      (!parent.numericField || editorGroupNesting(parent) > 0) &&
      outer
        ? {
            unwrap: () => {
              const index = outer.items.indexOf(parent);
              const items = [...outer.items];
              if (parent.items.length === 1) items.splice(index, 1, node);
              else {
                const remaining = {
                  ...parent,
                  items: parent.items.filter((child) => child !== node),
                };
                editor.inherit(parent, remaining);
                items.splice(index, 1, remaining, node);
              }
              const error = update(outer, { ...outer, items });
              if (!error) {
                if (parent.items.length === 1) editor.forget(parent);
                close();
                queueMicrotask(() =>
                  anchors.get(`field:${editor.id(node)}`)?.focus(),
                );
              }
              return error;
            },
          }
        : {}),
    };
  }
  function create(
    group: FilterEditorGroup,
    frames: readonly FilterCreationFrame[],
    field?: FilterField,
    path: readonly FilterNavigation[] = [],
  ) {
    const leaf: FilterEditorNode = field
      ? {
          kind: 'field',
          field: field.key,
          condition:
            field.valueType === 'boolean'
              ? { field: field.key, value: true }
              : null,
        }
      : { kind: 'group', operator: 'and', items: [] };
    let node: FilterEditorNode = leaf;
    for (const frame of [...frames].reverse()) {
      node =
        frame.kind === 'fieldset'
          ? {
              kind: 'group',
              operator: 'and',
              fieldset: frame.key,
              items: [node],
            }
          : {
              kind: 'scope',
              field: frame.key,
              value: { kind: 'group', operator: 'and', items: [node] },
            };
    }
    const error = update(group, { ...group, items: [...group.items, node] });
    if (!error) {
      if (field)
        setPopup({
          owner: editor.id(leaf),
          view: 'field',
          anchor: 'field',
          section: 'values',
          creation: true,
          navigation: { owner: editor.id(group), path },
        });
      else
        setPopup({
          owner: editor.id(leaf),
          view: 'add',
          anchor: 'add',
          section: 'values',
          creation: true,
        });
    }
    return error;
  }
  function contextButton(
    node: FilterEditorGroup | FilterEditorScope,
    caption: string,
    negated: boolean,
  ) {
    return (
      <button
        ref={anchor(`field:${editor.id(node)}`)}
        type="button"
        className={`${actions.secondary} ${styles.trigger}`}
        aria-label={`${caption}: ${negated ? '≠ ' : ''}${caption}`}
        aria-haspopup="dialog"
        aria-expanded={popup?.owner === editor.id(node)}
        onClick={() => open(node, 'field')}
      >
        <span>{negated ? `≠ ${caption}` : caption}</span>
        <MdExpandMore className={styles.chevron} aria-hidden="true" />
      </button>
    );
  }
  function groupOperator(group: FilterEditorGroup, trackAnchor: boolean) {
    if (
      trackAnchor &&
      group !== root &&
      !group.fieldset &&
      !group.numericField &&
      locations.get(editor.id(group))?.parent
    )
      return (
        <button
          ref={(element) => {
            anchor(`field:${editor.id(group)}`)(element);
            anchor(`operator:${editor.id(group)}`)(element);
          }}
          type="button"
          className={`${actions.secondary} ${styles.trigger}`}
          aria-label="Group operator"
          aria-haspopup="dialog"
          aria-expanded={popup?.owner === editor.id(group)}
          onClick={() => open(group, 'field')}
        >
          {filterGroupLabels[group.operator]}
          <MdExpandMore className={styles.chevron} aria-hidden="true" />
        </button>
      );
    return (
      <FilterSelect
        ref={trackAnchor ? anchor(`operator:${editor.id(group)}`) : undefined}
        className={styles.operator}
        aria-label="Group operator"
        value={group.operator}
        onChange={(event) => {
          const operator = event.currentTarget.value;
          if (operator === 'and' || operator === 'or')
            setActionError(update(group, { ...group, operator }));
        }}
      >
        <option value="and">{filterGroupLabels.and}</option>
        <option value="or">{filterGroupLabels.or}</option>
      </FilterSelect>
    );
  }
  function addNumericComparison(
    group: FilterEditorGroup,
    owner: FilterEditorGroup,
  ) {
    if (!owner.numericField) throw new Error('Missing numeric filter field.');
    if (popup?.comparisonGroup === editor.id(group)) {
      panel.current?.focus();
      return;
    }
    const leaf: FilterEditorField = {
      kind: 'field',
      field: owner.numericField,
      condition: null,
    };
    const error = update(group, { ...group, items: [...group.items, leaf] });
    if (error) {
      open(owner, 'field');
      setActionError(error);
      return;
    }
    setActionError(null);
    setPopup({
      owner: editor.id(leaf),
      view: 'field',
      anchor: 'field',
      section: 'matching',
      creation: false,
      comparisonGroup: editor.id(group),
    });
  }
  function numericAdd(group: FilterEditorGroup, owner: FilterEditorGroup) {
    const limited =
      countEditorItems(root) >= maxFilterItems &&
      popup?.comparisonGroup !== editor.id(group);
    return (
      <button
        ref={anchor(`add:${editor.id(group)}`)}
        type="button"
        className={`${actions.secondary} ${styles.add} ${styles.trigger}`}
        aria-label="Add field"
        aria-haspopup="dialog"
        aria-expanded={popup?.comparisonGroup === editor.id(group)}
        disabled={limited}
        title={limited ? 'Filter limit reached' : 'Add field'}
        onClick={() => addNumericComparison(group, owner)}
      >
        +
      </button>
    );
  }
  function renderNumericGroup(
    group: FilterEditorGroup,
    context: FilterContext,
  ) {
    const definition = context.fields.find(
      (field) => field.key === group.numericField,
    );
    if (!definition || !isNumericField(definition))
      throw new Error('Missing numeric filter definition.');
    const first = group.items[0];
    const add = (
      <div className={styles.trailingAdd}>{numericAdd(group, group)}</div>
    );
    return (
      <div
        className={`${styles.group} ${styles.numericField}`}
        role="group"
        aria-label={`${definition.label} filter`}
      >
        <div className={styles.inlineCriteria}>
          <div className={`${styles.inlineTail} ${styles.numericFirst}`}>
            <div className={styles.groupHeader}>
              <button
                ref={anchor(`field:${editor.id(group)}`)}
                type="button"
                className={`${actions.secondary} ${styles.trigger}`}
                aria-label={`${definition.label} condition`}
                aria-haspopup="dialog"
                aria-expanded={popup?.owner === editor.id(group)}
                onClick={() => open(group, 'field')}
              >
                <span title={definition.label}>{definition.label}</span>
                <MdExpandMore className={styles.chevron} aria-hidden="true" />
              </button>
              {group.items.length > 1 && groupOperator(group, true)}
            </div>
            {first && (
              <div className={styles.criterion} key={editor.id(first)}>
                {renderNode(first, context)}
              </div>
            )}
            {group.items.length <= 1 && add}
          </div>
          {group.items.slice(1, -1).map((node) => (
            <div className={styles.criterion} key={editor.id(node)}>
              {renderNode(node, context)}
            </div>
          ))}
          {group.items.length > 1 && (
            <div className={styles.inlineTail}>
              <div
                className={styles.criterion}
                key={editor.id(group.items.at(-1)!)}
              >
                {renderNode(group.items.at(-1)!, context)}
              </div>
              {add}
            </div>
          )}
        </div>
      </div>
    );
  }
  function renderGroup(
    group: FilterEditorGroup,
    context: FilterContext,
    header?: React.ReactNode,
    named?: string,
  ): React.ReactNode {
    const id = editor.id(group);
    const fieldset = group.fieldset && context.fieldsets[group.fieldset];
    const current = group.fieldset
      ? fieldsetContext(context, group.fieldset)
      : context;
    const nested = group.items.some((node) => {
      if (node.kind !== 'field') return true;
      const field = current.fields.find((field) => field.key === node.field);
      if (!field) throw new Error('Unsupported filter field.');
      return hasNamedFieldValue(field, node.condition);
    });
    const operator = groupOperator(group, true);
    const activeAdd =
      (popup?.view === 'add' && popup.owner === id) ||
      popup?.navigation?.owner === id;
    const numeric = numericOwner(group);
    const add = numeric ? (
      numericAdd(group, numeric)
    ) : (
      <button
        ref={anchor(`add:${id}`)}
        type="button"
        className={`${actions.secondary} ${styles.add} ${styles.trigger}`}
        aria-label="Add field"
        aria-haspopup="dialog"
        aria-expanded={activeAdd}
        disabled={countEditorItems(root) >= maxFilterItems && !activeAdd}
        title={
          countEditorItems(root) >= maxFilterItems
            ? 'Filter limit reached'
            : 'Add field'
        }
        onClick={() => open(group, 'add', true)}
      >
        +
      </button>
    );
    const isDefault = (node: FilterEditorNode) =>
      (node.kind === 'field' && node.quick) ||
      (node.kind === 'scope' && node.automatic);
    const displayItems =
      group === root
        ? [
            ...(config.defaults ?? []).flatMap(({ field, identity }) =>
              group.items.filter(
                (node) =>
                  node.kind !== 'group' &&
                  node.field === field &&
                  (identity
                    ? node.kind === 'scope' && node.automatic
                    : node.kind === 'field' && node.quick),
              ),
            ),
            ...group.items.filter((node) => !isDefault(node)),
          ]
        : group.items;
    const children = displayItems.map((node) => (
      <div key={editor.id(node)} className={styles.criterion}>
        {renderNode(node, current)}
      </div>
    ));
    return (
      <div
        className={`${styles.group}${nested ? '' : ` ${styles.inlineGroup}`}`}
        role="group"
        aria-label={
          group === root
            ? label
            : fieldset
              ? fieldset.label
              : (named ?? 'Filter subgroup')
        }
      >
        <div className={styles.groupHeader}>
          {header ??
            (fieldset && (
              <div className={styles.contextHeader}>
                {contextButton(group, fieldset.label, !!group.excluded)}
              </div>
            ))}
          {operator}
        </div>
        {nested ? (
          <div className={styles.branches}>
            {children.map((child, index) => (
              <div
                className={styles.branch}
                key={editor.id(displayItems[index]!)}
              >
                {child}
              </div>
            ))}
            <div className={`${styles.branch} ${styles.branchActions}`}>
              {add}
            </div>
          </div>
        ) : (
          <div className={styles.inlineCriteria}>
            {children.slice(0, -1)}
            <div className={styles.inlineTail}>
              {children.at(-1)}
              <div className={styles.trailingAdd}>{add}</div>
            </div>
          </div>
        )}
      </div>
    );
  }
  function renderNode(
    node: FilterEditorNode,
    context: FilterContext,
  ): React.ReactNode {
    if (node.kind === 'group')
      return node.numericField
        ? renderNumericGroup(node, context)
        : renderGroup(node, context);
    const field = context.fields.find((field) => field.key === node.field);
    if (!field) throw new Error('Unsupported filter field.');
    if (node.kind === 'scope') {
      const scope = context.scopes[node.field];
      const target = scope && config.contexts[scope.context];
      if (!target) throw new Error('Unsupported related filter context.');
      return renderGroup(
        node.value,
        target,
        <div className={styles.contextHeader}>
          {contextButton(node, field.label, node.comparison === 'ne')}
        </div>,
        field.label,
      );
    }
    const selection = choiceSelection(node, field);
    return (
      <FilterFieldControl
        definition={field}
        condition={node.condition}
        comparison={node.comparison ?? 'eq'}
        excluded={node.match === 'ne'}
        open={popup?.owner === editor.id(node)}
        anchor={anchor(`field:${editor.id(node)}`)}
        nameAnchor={anchor(`name:${editor.id(node)}`)}
        controlAnchor={anchor(`control:${editor.id(node)}`)}
        activeAnchor={
          popup?.owner === editor.id(node) ? popup.anchor : undefined
        }
        scalarDraft={node.scalarDraft}
        onOpen={() => open(node, 'field')}
        matching={config.matching}
        match={
          selection.excluded
            ? 'ne'
            : selection.operator === 'and'
              ? 'and'
              : 'eq'
        }
        onMatch={(match) =>
          setActionError(
            changeChoice(node, field, {
              ...selection,
              excluded: match === 'ne',
              ...(supportsAllChoices(field)
                ? { operator: match === 'and' ? 'and' : 'or' }
                : {}),
            }),
          )
        }
        onOpenName={() =>
          open(
            node,
            'field',
            false,
            field.valueType === 'soundProfile' ? 'values' : 'matching',
            'name',
          )
        }
        onProfileOperator={(operator) => {
          if (
            !node.condition ||
            !('field' in node.condition) ||
            !isSoundProfileCondition(node.condition)
          )
            throw new Error('Sound Profile condition is required.');
          const error = changeField(node, {
            ...node.condition,
            value: { ...node.condition.value, operator },
          });
          if (!error) {
            const draft = editor.drafts.get(editor.id(node));
            if (draft)
              editor.drafts.set(editor.id(node), { ...draft, operator });
          }
          setActionError(error);
        }}
      />
    );
  }
  function renderField(location: Location) {
    const { node, definition } = location;
    if (node.kind === 'group') {
      if (!node.fieldset) return groupOperator(node, false);
      const labels =
        node.fieldset && location.context.fieldsets[node.fieldset]?.matchLabels;
      if (!labels) throw new Error('Missing fieldset match labels.');
      return (
        <FilterMatchChoices
          label={`${ownerLabel} condition`}
          choices={[
            { value: true, label: labels.positive },
            { value: false, label: labels.negative },
          ]}
          selected={!node.excluded}
          onChange={(positive) =>
            setActionError(
              finishSelection(update(node, { ...node, excluded: !positive })),
            )
          }
        />
      );
    }
    if (node.kind === 'scope') {
      const labels = location.context.scopes[node.field]?.matchLabels;
      if (!labels) throw new Error('Missing related match labels.');
      return (
        <FilterMatchChoices
          label={`${ownerLabel} condition`}
          choices={[
            { value: true, label: labels.positive },
            { value: false, label: labels.negative },
          ]}
          selected={node.comparison !== 'ne'}
          onChange={(positive) =>
            setActionError(
              finishSelection(
                update(node, { ...node, comparison: positive ? 'eq' : 'ne' }),
              ),
            )
          }
        />
      );
    }
    if (!definition) throw new Error('Missing field definition.');
    if (definition.valueType === 'soundProfile') {
      const filter =
        node.condition &&
        'field' in node.condition &&
        isSoundProfileCondition(node.condition)
          ? node.condition.value
          : undefined;
      return (
        <SoundProfileFilterEditor
          drafts={editor.drafts}
          draftKey={editor.id(node)}
          {...(filter ? { filter } : {})}
          onApply={(value) => {
            const error = changeField(node, { field: 'soundProfile', value });
            if (!error && !popup?.creation) close();
            return error;
          }}
        />
      );
    }
    if (
      supportsChoiceSelection(definition) ||
      definition.valueType === 'boolean'
    ) {
      return (
        <FilterChoiceEditor
          definition={definition}
          labelledBy={popup?.creation ? `${titleId}-field` : titleId}
          matching={config.matching}
          view={popup?.section ?? 'values'}
          onViewChange={(section) =>
            setPopup((current) => (current ? { ...current, section } : current))
          }
          selection={choiceSelection(node, definition)}
          onChange={(selection) => {
            const error = changeChoice(node, definition, selection);
            return definition.valueType === 'boolean'
              ? finishSelection(error)
              : error;
          }}
        />
      );
    }
    const condition: ScalarFilterCondition | null =
      node.condition && isScalarCondition(node.condition)
        ? node.condition
        : null;
    const comparison = node.comparison ?? condition?.comparison ?? 'eq';
    return (
      <FilterScalarEditor
        definition={definition}
        draft={node.scalarDraft}
        condition={condition}
        comparison={comparison}
        onComparison={(comparison) =>
          update(node, {
            ...node,
            comparison,
            condition: condition ? { ...condition, comparison } : null,
          })
        }
        matching={config.matching}
        view={popup?.section ?? 'values'}
        onViewChange={(section) =>
          setPopup((current) => (current ? { ...current, section } : current))
        }
        onChange={(draft, condition) => {
          const error = update(node, {
            ...node,
            comparison,
            condition,
            scalarDraft: draft,
          });
          if (error) {
            const retained = {
              ...node,
              comparison,
              scalarDraft: { ...draft, error },
            };
            editor.inherit(node, retained);
            const next = replace(root, node, retained);
            setRoot(next);
            onChange(projectFilterGroup(next), scalarDraftError(next));
          }
          return error ?? draft.error;
        }}
        onFinish={close}
      />
    );
  }
  return (
    <>
      {renderGroup(root, config.root)}
      {!popup && actionError && (
        <p className={styles.error} role="alert">
          {actionError}
        </p>
      )}
      {popup && active && (
        <div
          ref={panel}
          className={`${styles.panel}${profile ? ` ${styles.widePanel}` : ''}`}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          style={{ zIndex: Z_INDEX_RECORD.feedback }}
          onKeyDownCapture={(event) => {
            if (event.key === 'Escape' && !popup.creation) {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
        >
          <div className={styles.pickerHeader}>
            <strong id={titleId}>
              {profile
                ? 'Sound Profile'
                : popup.view === 'add' || popup.creation
                  ? 'Add field'
                  : ownerLabel}
            </strong>
            <div className={styles.headerActions}>
              {popup.view === 'field' && active.parent && (
                <FilterNodeActions
                  label={ownerLabel ?? label}
                  actions={operations(active.node)}
                  onResult={setActionError}
                />
              )}
              <button
                type="button"
                className={`${actions.secondary} ${styles.clear}`}
                aria-label={
                  profile
                    ? 'Close'
                    : popup.creation
                      ? 'Close Add field'
                      : `Close ${ownerLabel?.toLowerCase()} filter`
                }
                onClick={close}
              >
                <MdClose aria-hidden="true" />
              </button>
            </div>
          </div>
          {popup.creation && popup.view === 'field' && navigation && (
            <nav className={styles.breadcrumbs} aria-label="Field picker path">
              <button
                type="button"
                className={styles.pickerLink}
                aria-label="Back to previous field level"
                onClick={() =>
                  setPopup({
                    owner: navigation.owner,
                    view: 'add',
                    anchor: 'add',
                    section: 'values',
                    creation: true,
                    navigation,
                  })
                }
              >
                Back
              </button>
              {navigation.path.map(({ entry }, index) => (
                <span key={index}>
                  {index > 0 && <MdChevronRight aria-hidden="true" />}
                  {entry.label}
                </span>
              ))}
              <span id={`${titleId}-field`} aria-current="page">
                <MdChevronRight aria-hidden="true" />
                {ownerLabel}
              </span>
            </nav>
          )}
          {actionError && (
            <p className={styles.error} role="alert">
              {actionError}
            </p>
          )}
          {popup.view === 'add' && activeGroup ? (
            <FilterFieldPicker
              initialPath={popup.navigation?.path ?? []}
              context={
                activeGroup.fieldset
                  ? fieldsetContext(active.context, activeGroup.fieldset)
                  : active.context
              }
              contexts={config.contexts}
              allowGroup={active.depth < maxFilterDepth}
              onCreate={(field, frames, path) =>
                create(activeGroup, frames, field, path)
              }
              onGroup={(frames) => create(activeGroup, frames)}
            />
          ) : (
            <div
              className={profile ? styles.profileBody : undefined}
              key={popup.owner}
            >
              {renderField(active)}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export function FilterTreeSearch({
  state,
  config,
  label,
  onChange,
}: {
  state: FilterTreeState;
  config: FilterTreeConfig;
  label: string;
  onChange: (group: FilterGroup, error: string | null) => void;
}) {
  return 'error' in state ? (
    <div>
      <p className={styles.error} role="alert">
        {state.error}
      </p>
      <button
        type="button"
        className={`${actions.secondary} ${styles.reset}`}
        onClick={() => onChange({ operator: 'and', items: [] }, null)}
      >
        Clear filters
      </button>
    </div>
  ) : (
    <SearchEditor
      group={state.group}
      config={config}
      label={label}
      onChange={onChange}
    />
  );
}
