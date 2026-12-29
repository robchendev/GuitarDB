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
  operator?: 'and' | 'or';
};

export function supportsChoiceSelection(definition: FilterField) {
  return definition.fixedChoices || definition.valueType === 'id';
}

export function readFixedChoices(
  item: FilterItem,
  definition: FilterField,
): FixedChoiceSelection | undefined {
  if (!supportsChoiceSelection(definition)) return;
  if ('operator' in item && (item.fieldset || item.items.length < 2)) return;
  const conditions = 'operator' in item ? item.items : [item];
  if (!conditions.length) return;
  const first = conditions[0];
  if (!first || !('field' in first)) return;
  const comparison = 'comparison' in first ? (first.comparison ?? 'eq') : 'eq';
  if (comparison !== 'eq' && comparison !== 'ne') return;
  if (
    'operator' in item &&
    item.operator !== (comparison === 'ne' ? 'and' : 'or') &&
    !(definition.valueType === 'enumSet' && comparison === 'eq')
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
  return {
    values,
    excluded: comparison === 'ne',
    ...(definition.valueType === 'enumSet' &&
    'operator' in item &&
    comparison === 'eq'
      ? { operator: item.operator }
      : {}),
  };
}

export function fixedChoiceCondition(
  definition: FilterField,
  { values, excluded, operator }: FixedChoiceSelection,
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
    : {
        operator: excluded
          ? 'and'
          : definition.valueType === 'enumSet'
            ? (operator ?? 'or')
            : 'or',
        items,
      };
}
