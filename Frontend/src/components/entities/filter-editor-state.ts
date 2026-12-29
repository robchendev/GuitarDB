import type { SoundProfileFilterDraft } from '@/components/sound-profile/sound-profile-filter-draft';
import { countFilterItems } from '@/lib/entities/filter-tree';
import { readFixedChoices } from '@/lib/entities/fixed-choice-filter';
import { fieldsetContext, isScopedFilter } from '@/lib/entities/scoped-filter';
import type {
  FilterComparison,
  FilterField,
  FilterContext,
  FilterGroup,
  FilterTreeConfig,
  ScalarFilterCondition,
} from '@/types/entity-filters';

type Condition = FilterGroup['items'][number];
export type FilterScalarDraft = {
  value: string;
  error: string | null;
};
export type FilterEditorField = {
  kind: 'field';
  field: string;
  condition: Condition | null;
  quick?: boolean;
  automatic?: boolean;
  match?: 'eq' | 'and' | 'ne';
  comparison?: FilterComparison;
  scalarDraft?: FilterScalarDraft;
};
export type FilterEditorGroup = Omit<FilterGroup, 'items'> & {
  kind: 'group';
  items: FilterEditorNode[];
  numericField?: string;
};
export type FilterEditorScope = {
  kind: 'scope';
  field: string;
  value: FilterEditorGroup;
  comparison?: 'eq' | 'ne';
  automatic?: boolean;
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

export function isNumericField(definition: FilterField) {
  return (
    definition.valueType === 'number' || definition.valueType === 'integer'
  );
}

function numericGroupField(
  group: FilterGroup,
  fields: FilterContext['fields'],
) {
  if (group.fieldset || group.excluded || group.items.length < 2) return;
  let key: string | undefined;
  function matches(node: Condition): boolean {
    if ('operator' in node)
      return (
        !node.fieldset &&
        !node.excluded &&
        node.items.length > 0 &&
        node.items.every(matches)
      );
    if (!isScalarCondition(node) || typeof node.value !== 'number')
      return false;
    const definition = fields.find((field) => field.key === node.field);
    if (!definition || !isNumericField(definition)) return false;
    key ??= node.field;
    return key === node.field;
  }
  return group.items.every(matches) ? key : undefined;
}

export function editorGroupNesting(group: FilterEditorGroup) {
  return group.numericField && group.items.length <= 1 ? 0 : 1;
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
    return value.items.length
      ? node.numericField && value.items.length === 1
        ? value.items
        : [value]
      : [];
  });
  return {
    operator: group.operator,
    items,
    ...(group.fieldset ? { fieldset: group.fieldset } : {}),
    ...(group.excluded ? { excluded: true } : {}),
  };
}

export function countEditorItems(group: FilterEditorGroup): number {
  return group.items.reduce((total, node) => {
    if (node.kind === 'field')
      return (
        total +
        (node.condition && 'operator' in node.condition
          ? 1 + countFilterItems(node.condition)
          : (node.quick || node.automatic) && !node.condition
            ? 0
            : 1)
      );
    const children = countEditorItems(
      node.kind === 'scope' ? node.value : node,
    );
    return (
      total +
      (node.kind === 'scope' && node.automatic && children === 0
        ? 0
        : node.kind === 'group' && node.numericField
          ? node.items.length
            ? editorGroupNesting(node) + children
            : 1
          : 1 + children)
    );
  }, 0);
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
          : (node.kind === 'scope' ? 1 : editorGroupNesting(node)) +
              editorDepth(node.kind === 'scope' ? node.value : node),
      ),
    0,
  );
}

export function scalarDraftError(group: FilterEditorGroup): string | null {
  for (const node of group.items) {
    const error =
      node.kind === 'field'
        ? node.scalarDraft?.error
        : scalarDraftError(node.kind === 'scope' ? node.value : node);
    if (error) return error;
  }
  return null;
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
  function findField(
    group: FilterEditorGroup,
    field: string,
  ): FilterEditorField | undefined {
    for (const node of group.items) {
      if (node.kind === 'field' && node.field === field) return node;
      if (node.kind === 'group') {
        const found = findField(node, field);
        if (found) return found;
      }
    }
    return undefined;
  }
  function findScope(
    group: FilterEditorGroup,
    field: string,
  ): FilterEditorScope | undefined {
    for (const node of group.items) {
      if (node.kind === 'scope' && node.field === field) return node;
      if (node.kind === 'group') {
        const found = findScope(node, field);
        if (found) return found;
      }
    }
    return undefined;
  }
  function normalize(
    group: FilterEditorGroup,
    config: FilterTreeConfig,
  ): FilterEditorGroup {
    function normalizeGroup(
      group: FilterEditorGroup,
      context: FilterContext,
      numericField = group.numericField,
    ): FilterEditorGroup {
      const current = group.fieldset
        ? fieldsetContext(context, group.fieldset)
        : context;
      const items = group.items.map<FilterEditorNode>((node) => {
        if (node.kind === 'scope') {
          const scope = current.scopes[node.field];
          const target = scope && config.contexts[scope.context];
          if (!target) throw new Error('Unsupported related filter context.');
          const value = normalizeGroup(node.value, target);
          if (value === node.value) return node;
          const next = { ...node, value };
          inherit(node, next);
          return next;
        }
        if (node.kind === 'group')
          return normalizeGroup(
            node,
            current,
            node.numericField ?? numericField,
          );
        const definition = current.fields.find(
          (field) => field.key === node.field,
        );
        if (!definition) throw new Error('Unsupported filter field.');
        return isNumericField(definition) && numericField !== node.field
          ? {
              kind: 'group',
              operator: 'and',
              numericField: node.field,
              items: [node],
            }
          : node;
      });
      if (items.every((node, index) => node === group.items[index]))
        return group;
      const next = { ...group, items };
      inherit(group, next);
      return next;
    }
    return normalizeGroup(group, config.root);
  }
  function read(
    group: FilterGroup,
    config: FilterTreeConfig,
  ): FilterEditorGroup {
    const { contexts, defaults = [] } = config;
    function readGroup(
      group: FilterGroup,
      context: FilterContext,
      root: boolean,
      numericField?: string,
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
            value: readGroup(node.value, target, false),
            ...(node.comparison ? { comparison: node.comparison } : {}),
          };
        }
        if ('operator' in node) {
          const definition = current.fields.find((field) =>
            readFixedChoices(node, field),
          );
          if (definition)
            return { kind: 'field', field: definition.key, condition: node };
          const numeric = numericField
            ? undefined
            : numericGroupField(node, current.fields);
          const value = readGroup(
            node,
            current,
            false,
            numeric ?? numericField,
          );
          return numeric ? { ...value, numericField: numeric } : value;
        }
        return { kind: 'field', field: node.field, condition: node };
      });
      if (root && !group.fieldset) {
        defaults.forEach(({ field, identity }) => {
          if (!identity) {
            if (!current.fields.some((definition) => definition.key === field))
              throw new Error('Missing default filter field.');
            const existing = findField(
              { ...group, kind: 'group', items },
              field,
            );
            if (existing) existing.quick = true;
            else
              items.push({
                kind: 'field',
                field,
                condition: null,
                quick: true,
              });
            return;
          }
          const scope = current.scopes[field];
          const target = scope && contexts[scope.context];
          if (!target?.fields.some((definition) => definition.key === identity))
            throw new Error('Missing default related identity filter.');
          const existing = findScope({ ...group, kind: 'group', items }, field);
          const node: FilterEditorScope = existing ?? {
            kind: 'scope',
            field,
            value: { kind: 'group', operator: 'and', items: [] },
          };
          node.automatic = true;
          const selected = findField(node.value, identity);
          if (selected) selected.automatic = true;
          else
            node.value.items.push({
              kind: 'field',
              field: identity,
              condition: null,
              automatic: true,
            });
          if (!existing) items.push(node);
        });
      }
      return {
        kind: 'group',
        operator: group.operator,
        items,
        ...(group.fieldset ? { fieldset: group.fieldset } : {}),
        ...(group.excluded ? { excluded: true } : {}),
      };
    }
    return normalize(readGroup(group, config.root, true), config);
  }
  return { id, inherit, remove, forget, read, normalize, drafts, anchors };
}

export type FilterEditorState = ReturnType<typeof createFilterEditorState>;

export function hasNamedFieldValue(
  definition: FilterField,
  condition: Condition | null,
) {
  return (
    condition !== null &&
    ['country', 'date', 'soundProfile'].includes(definition.valueType)
  );
}
