import type {
  FilterField,
  FilterGroup,
  FilterValue,
  ScalarFilterCondition,
} from '@/types/entity-filters';

type FilterItem = FilterGroup['items'][number];
export type FixedChoiceSelection = {
  values: FilterValue[];
  excluded: boolean;
};

export function readFixedChoices(
  item: FilterItem,
  definition: FilterField,
): FixedChoiceSelection | undefined {
  if (!definition.fixedChoices) return;
  if ('operator' in item && item.items.length < 2) return;
  const conditions = 'operator' in item ? item.items : [item];
  if (!conditions.length) return;
  const first = conditions[0];
  if (!first || !('field' in first)) return;
  const comparison = 'comparison' in first ? (first.comparison ?? 'eq') : 'eq';
  if (comparison !== 'eq' && comparison !== 'ne') return;
  if (
    'operator' in item &&
    item.operator !== (comparison === 'ne' ? 'and' : 'or')
  )
    return;
  const values: FilterValue[] = [];
  for (const condition of conditions) {
    if (
      !('field' in condition) ||
      condition.field !== definition.key ||
      typeof condition.value === 'object' ||
      ('comparison' in condition ? (condition.comparison ?? 'eq') : 'eq') !==
        comparison
    )
      return;
    if (!values.includes(condition.value)) values.push(condition.value);
  }
  return { values, excluded: comparison === 'ne' };
}

export function fixedChoiceCondition(
  definition: FilterField,
  { values, excluded }: FixedChoiceSelection,
): FilterItem | null {
  const items: ScalarFilterCondition[] = values.map((value) => ({
    field: definition.key,
    value,
    ...(excluded ? { comparison: 'ne' } : {}),
  }));
  const first = items[0];
  if (!first) return null;
  return items.length === 1
    ? first
    : { operator: excluded ? 'and' : 'or', items };
}
