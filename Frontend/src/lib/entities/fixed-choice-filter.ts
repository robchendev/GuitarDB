import type {
  FilterField,
  FilterGroup,
  FilterMatchConfiguration,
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

export function supportsAllChoices(definition: FilterField) {
  return !!definition.choiceOperator;
}

export function filterChoiceMatches(
  definition: FilterField,
  matching: FilterMatchConfiguration,
) {
  return matching.choices.filter(
    (choice) =>
      (!definition.equalityOnly || choice.value !== 'ne') &&
      (supportsAllChoices(definition) || choice.value !== 'and'),
  );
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
    !(supportsAllChoices(definition) && comparison === 'eq')
  )
    return;
  const values: FilterValue[] = [];
  for (const condition of conditions) {
    if (
      !('field' in condition) ||
      condition.field !== definition.key ||
      typeof condition.value === 'object' ||
      ('operator' in item &&
        'choiceOperator' in condition &&
        condition.choiceOperator !== undefined) ||
      ('comparison' in condition ? (condition.comparison ?? 'eq') : 'eq') !==
        comparison
    )
      return;
    if (!values.includes(condition.value)) values.push(condition.value);
  }
  return {
    values,
    excluded: comparison === 'ne',
    ...(supportsAllChoices(definition) && comparison === 'eq'
      ? {
          operator:
            'operator' in item
              ? item.operator
              : (('choiceOperator' in item ? item.choiceOperator : undefined) ??
                definition.choiceOperator ??
                'or'),
        }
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
  const choiceOperator = supportsAllChoices(definition)
    ? (operator ?? definition.choiceOperator)
    : undefined;
  return items.length === 1
    ? !excluded && choiceOperator
      ? { ...first, choiceOperator }
      : first
    : {
        operator: excluded ? 'and' : (choiceOperator ?? 'or'),
        items,
      };
}
