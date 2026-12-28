import type { SoundProfileFilterDraft } from '@/components/sound-profile/sound-profile-filter-draft';
import { countFilterItems } from '@/lib/entities/filter-tree';
import { readFixedChoices } from '@/lib/entities/fixed-choice-filter';
import { fieldsetContext, isScopedFilter } from '@/lib/entities/scoped-filter';
import type {
  FilterComparison,
  FilterContext,
  FilterContexts,
  FilterGroup,
  ScalarFilterCondition,
} from '@/types/entity-filters';

type Condition = FilterGroup['items'][number];
export type FilterEditorField = {
  kind: 'field';
  field: string;
  condition: Condition | null;
  quick?: boolean;
  match?: 'eq' | 'and' | 'ne';
  comparison?: FilterComparison;
};
export type FilterEditorGroup = Omit<FilterGroup, 'items'> & {
  kind: 'group';
  items: FilterEditorNode[];
};
export type FilterEditorScope = {
  kind: 'scope';
  field: string;
  value: FilterEditorGroup;
  comparison?: 'eq' | 'ne';
};
export type FilterEditorNode =
  | FilterEditorField
  | FilterEditorGroup
  | FilterEditorScope;

export function isScalarCondition(
  condition: Condition,
): condition is ScalarFilterCondition {
  return 'field' in condition && typeof condition.value !== 'object';
}

export function projectFilterGroup(group: FilterEditorGroup): FilterGroup {
  const items = group.items.flatMap<Condition>((node) => {
    if (node.kind === 'field') return node.condition ? [node.condition] : [];
    if (node.kind === 'scope') {
      const value = projectFilterGroup(node.value);
      return value.items.length
        ? [
            {
              field: node.field,
              value,
              ...(node.comparison ? { comparison: node.comparison } : {}),
            },
          ]
        : [];
    }
    const value = projectFilterGroup(node);
    return value.items.length ? [value] : [];
  });
  return {
    operator: group.operator,
    items,
    ...(group.fieldset ? { fieldset: group.fieldset } : {}),
    ...(group.excluded ? { excluded: true } : {}),
  };
}

export function countEditorItems(group: FilterEditorGroup): number {
  return group.items.reduce(
    (total, node) =>
      total +
      (node.kind === 'field'
        ? node.condition && 'operator' in node.condition
          ? 1 + countFilterItems(node.condition)
          : node.quick && !node.condition
            ? 0
            : 1
        : 1 + countEditorItems(node.kind === 'scope' ? node.value : node)),
    0,
  );
}

export function editorDepth(group: FilterEditorGroup): number {
  return group.items.reduce(
    (depth, node) =>
      Math.max(
        depth,
        node.kind === 'field'
          ? node.condition && 'operator' in node.condition
            ? 1
            : 0
          : 1 + editorDepth(node.kind === 'scope' ? node.value : node),
      ),
    0,
  );
}

export function createFilterEditorState() {
  const identities = new WeakMap<object, string>();
  const drafts = new Map<string, SoundProfileFilterDraft>();
  const anchors = new Map<string, HTMLElement>();
  let nextId = 0;
  function id(node: object): string {
    const existing = identities.get(node);
    if (existing) return existing;
    const value = String(++nextId);
    identities.set(node, value);
    return value;
  }
  function inherit(previous: object, next: object) {
    identities.set(next, id(previous));
  }
  function forget(node: object) {
    drafts.delete(id(node));
  }
  function remove(node: FilterEditorNode) {
    forget(node);
    if (node.kind === 'group') node.items.forEach(remove);
    else if (node.kind === 'scope') remove(node.value);
  }
  function read(
    group: FilterGroup,
    context: FilterContext,
    contexts: FilterContexts,
    root = true,
  ): FilterEditorGroup {
    const current = group.fieldset
      ? fieldsetContext(context, group.fieldset)
      : context;
    const items = group.items.map<FilterEditorNode>((node) => {
      if (isScopedFilter(node)) {
        const scope = current.scopes[node.field];
        const target = scope && contexts[scope.context];
        if (!target) throw new Error('Unsupported related filter context.');
        return {
          kind: 'scope',
          field: node.field,
          value: read(node.value, target, contexts, false),
          ...(node.comparison ? { comparison: node.comparison } : {}),
        };
      }
      if ('operator' in node) {
        const definition = current.fields.find((field) =>
          readFixedChoices(node, field),
        );
        if (definition)
          return { kind: 'field', field: definition.key, condition: node };
        return read(node, current, contexts, false);
      }
      return { kind: 'field', field: node.field, condition: node };
    });
    if (root) {
      const defaults = current.fields.filter((field) => field.quick);
      const empty: FilterEditorNode[] = [];
      defaults.forEach((field) => {
        const index = items.findIndex(
          (node) => node.kind === 'field' && node.field === field.key,
        );
        const existing = index >= 0 ? items[index] : undefined;
        if (existing?.kind === 'field')
          items[index] = { ...existing, quick: true };
        else
          empty.push({
            kind: 'field',
            field: field.key,
            condition: null,
            quick: true,
          });
      });
      items.push(...empty);
    }
    return {
      kind: 'group',
      operator: group.operator,
      items,
      ...(group.fieldset ? { fieldset: group.fieldset } : {}),
      ...(group.excluded ? { excluded: true } : {}),
    };
  }
  return { id, inherit, remove, forget, read, drafts, anchors };
}

export type FilterEditorState = ReturnType<typeof createFilterEditorState>;
