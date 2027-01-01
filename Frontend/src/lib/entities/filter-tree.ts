import { z } from 'zod';
import { filterComparisonLabels } from '@/config/filter-match-labels';
import { soundProfileFilterSchema } from '@/lib/sound-profile/filter';
import { fieldsetContext, isScopedFilter } from './scoped-filter';
import {
  decodeFilterTree,
  encodeFilterTree,
  FilterEncodingError,
} from './filter-tree-encoding';

import type {
  DirectorySearchParams,
  FilterField,
  FilterGroup,
  FilterComparison,
  FilterContext,
  FilterContexts,
} from '@/types/entity-filters';

const conditionSchema = z.strictObject({
  field: z.string().min(1),
  value: z.union([z.number(), z.string(), z.boolean()]),
  comparison: z.enum(['eq', 'ne', 'gt', 'gte', 'lt', 'lte']).optional(),
  choiceOperator: z.enum(['and', 'or']).optional(),
});
const groupSchema = z.strictObject({
  operator: z.enum(['and', 'or']),
  items: z.array(z.unknown()),
  fieldset: z.string().min(1).optional(),
  excluded: z.boolean().optional(),
});
const scopeSchema = z.strictObject({
  field: z.string().min(1),
  comparison: z.enum(['eq', 'ne']).optional(),
  value: groupSchema,
});
const soundProfileConditionSchema = z.strictObject({
  field: z.literal('soundProfile'),
  value: soundProfileFilterSchema,
});

export const maxFilterDepth = 4;
export const maxFilterItems = 32;
export const maxFilterLength = 4096;
const invalidLink = 'The filters in this URL are invalid.';
export type FilterTreeState = { group: FilterGroup } | { error: string };

export function filterValueError(definition: FilterField) {
  return `Invalid value for the ${definition.label} filter.`;
}

export function isValidFilterNumber(value: unknown, definition: FilterField) {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    (definition.valueType !== 'integer' ||
      (Number.isInteger(value) && value <= 2_147_483_647))
  );
}

function readGroup(
  input: unknown,
  fields: ReadonlyMap<string, FilterField>,
  directory: string,
  depth: number,
  budget: { remaining: number },
  context?: FilterContext,
  contexts?: FilterContexts,
): FilterTreeState {
  const parsed = groupSchema.safeParse(input);
  if (
    !parsed.success ||
    (parsed.data.excluded !== undefined && !parsed.data.fieldset) ||
    depth > maxFilterDepth ||
    parsed.data.items.length > budget.remaining
  )
    return { error: invalidLink };

  if (parsed.data.fieldset) {
    if (!context?.fieldsets[parsed.data.fieldset])
      return { error: invalidLink };
    context = fieldsetContext(context, parsed.data.fieldset);
    fields = new Map(context.fields.map((field) => [field.key, field]));
  }
  const items: FilterGroup['items'] = [];
  for (const raw of parsed.data.items) {
    if (--budget.remaining < 0) return { error: invalidLink };
    const profile = soundProfileConditionSchema.safeParse(raw);
    if (profile.success) {
      if (fields.get('soundProfile')?.valueType !== 'soundProfile')
        return { error: invalidLink };
      items.push(profile.data);
      continue;
    }
    const scope = scopeSchema.safeParse(raw);
    if (scope.success) {
      const relation = context?.scopes[scope.data.field];
      const target = relation && contexts?.[relation.context];
      if (!fields.has(scope.data.field) || !target || scope.data.value.fieldset)
        return { error: invalidLink };
      const child = readGroup(
        scope.data.value,
        new Map(target.fields.map((field) => [field.key, field])),
        target.label,
        depth + 1,
        budget,
        target,
        contexts,
      );
      if ('error' in child) return child;
      items.push({
        field: scope.data.field,
        value: child.group,
        ...(scope.data.comparison ? { comparison: scope.data.comparison } : {}),
      });
      continue;
    }
    const condition = conditionSchema.safeParse(raw);
    if (!condition.success) {
      const subgroup = readGroup(
        raw,
        fields,
        directory,
        depth + 1,
        budget,
        context,
        contexts,
      );
      if ('error' in subgroup) return subgroup;
      items.push(subgroup.group);
      continue;
    }

    const { field, value, comparison, choiceOperator } = condition.data;
    const definition = fields.get(field);
    if (!definition)
      return { error: `'${field}' is not a filter for ${directory}.` };
    const operation = comparison ?? 'eq';
    const invalid = {
      error: filterValueError(definition),
    };
    if (definition.valueType === 'soundProfile') return invalid;
    if (choiceOperator && (!definition.choiceOperator || operation !== 'eq'))
      return invalid;
    if (
      !(
        definition.fixedChoices &&
        !definition.equalityOnly &&
        operation === 'ne'
      ) &&
      !filterComparisons(definition).some(([key]) => key === operation)
    )
      return invalid;
    const item = {
      field,
      value,
      ...(comparison ? { comparison } : {}),
      ...(choiceOperator ? { choiceOperator } : {}),
    };
    if (
      definition.valueType === 'number' ||
      definition.valueType === 'integer'
    ) {
      if (!isValidFilterNumber(value, definition)) return invalid;
      items.push(item);
    } else if (
      definition.valueType === 'enum' ||
      definition.valueType === 'boolean'
    ) {
      if (!definition.values?.some((option) => option.id === value))
        return invalid;
      items.push(item);
    } else if (definition.valueType === 'id') {
      if (
        typeof value !== 'number' ||
        !Number.isInteger(value) ||
        value < 1 ||
        value > 2_147_483_647
      )
        return { error: `Invalid value for the ${definition.label} filter.` };
      items.push(item);
    } else if (definition.valueType === 'date') {
      if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}T00:00:00Z$/.test(value) ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value.slice(0, 10)
      )
        return { error: `Invalid value for the ${definition.label} filter.` };
      items.push(item);
    } else {
      if (typeof value !== 'string' || !/^[a-z]{2}$/i.test(value))
        return { error: `Invalid value for the ${definition.label} filter.` };
      items.push(item);
    }
  }
  return {
    group: {
      operator: parsed.data.operator,
      items,
      ...(parsed.data.fieldset ? { fieldset: parsed.data.fieldset } : {}),
      ...(parsed.data.excluded ? { excluded: true } : {}),
    },
  };
}

export function filterComparisons(
  field: FilterField,
): readonly (readonly [FilterComparison, string])[] {
  if (
    field.valueType === 'date' ||
    field.valueType === 'boolean' ||
    (field.valueType === 'enum' && field.values?.length === 2) ||
    field.equalityOnly
  )
    return [['eq', filterComparisonLabels.eq]];
  return [
    ['eq', filterComparisonLabels.eq],
    ['ne', filterComparisonLabels.ne],
    ...(field.valueType === 'number' || field.valueType === 'integer'
      ? ([
          ['gt', filterComparisonLabels.gt],
          ['gte', filterComparisonLabels.gte],
          ['lt', filterComparisonLabels.lt],
          ['lte', filterComparisonLabels.lte],
        ] as const)
      : []),
  ];
}
export function readFilterTree(
  search: URLSearchParams,
  fields: readonly FilterField[],
  directory: string,
  context?: FilterContext,
  contexts?: FilterContexts,
): FilterTreeState {
  const values = search.getAll('filters');
  if (values.length === 0) return { group: { operator: 'and', items: [] } };
  const [encoded] = values;
  if (values.length !== 1 || !encoded || encoded.length > maxFilterLength)
    return { error: invalidLink };
  try {
    const input = decodeFilterTree(encoded, {
      length: maxFilterLength,
      items: maxFilterItems,
      depth: maxFilterDepth,
    });
    return readGroup(
      input,
      new Map(fields.map((field) => [field.key, field])),
      directory,
      0,
      { remaining: maxFilterItems },
      context,
      contexts,
    );
  } catch (error) {
    if (error instanceof FilterEncodingError) return { error: invalidLink };
    throw error;
  }
}

export function serializeFilterTree(group: FilterGroup): string {
  return group.items.length || group.operator === 'or' || group.fieldset
    ? encodeFilterTree(group)
    : '';
}

export function directorySearchQuery(params: DirectorySearchParams) {
  const search = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.name) search.set('name', params.name);
  const filters = params.filters && serializeFilterTree(params.filters);
  if (filters) search.set('filters', filters);
  return search;
}

export function countFilterItems(group: FilterGroup): number {
  return group.items.reduce(
    (count, item) =>
      count +
      1 +
      ('operator' in item
        ? countFilterItems(item)
        : isScopedFilter(item)
          ? countFilterItems(item.value)
          : 0),
    0,
  );
}
