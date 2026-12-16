import { z } from 'zod';

import type {
  DirectorySearchParams,
  FilterField,
  FilterGroup,
} from '@/types/entity-filters';

const conditionSchema = z.strictObject({
  field: z.string().min(1),
  value: z.union([z.number(), z.string()]),
});
const groupSchema = z.strictObject({
  operator: z.enum(['and', 'or']),
  items: z.array(z.unknown()),
});

export const maxFilterDepth = 3;
export const maxFilterItems = 32;
const invalidLink = 'The filters in this URL are invalid.';
export type FilterTreeState = { group: FilterGroup } | { error: string };

function readGroup(
  input: unknown,
  fields: ReadonlyMap<string, FilterField>,
  directory: string,
  depth: number,
  budget: { remaining: number },
): FilterTreeState {
  const parsed = groupSchema.safeParse(input);
  if (
    !parsed.success ||
    depth > maxFilterDepth ||
    parsed.data.items.length > budget.remaining
  )
    return { error: invalidLink };

  const items: FilterGroup['items'] = [];
  for (const raw of parsed.data.items) {
    if (--budget.remaining < 0) return { error: invalidLink };
    const condition = conditionSchema.safeParse(raw);
    if (!condition.success) {
      const subgroup = readGroup(raw, fields, directory, depth + 1, budget);
      if ('error' in subgroup) return subgroup;
      items.push(subgroup.group);
      continue;
    }

    const { field, value } = condition.data;
    const definition = fields.get(field);
    if (!definition)
      return { error: `'${field}' is not a filter for ${directory}.` };
    if (definition.valueType === 'id') {
      if (
        typeof value !== 'number' ||
        !Number.isInteger(value) ||
        value < 1 ||
        value > 2_147_483_647
      )
        return { error: `Invalid value for the ${definition.label} filter.` };
      items.push({ field, value });
    } else if (definition.valueType === 'date') {
      if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}T00:00:00Z$/.test(value) ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value.slice(0, 10)
      )
        return { error: `Invalid value for the ${definition.label} filter.` };
      items.push({ field, value });
    } else {
      if (typeof value !== 'string' || !/^[a-z]{2}$/i.test(value))
        return { error: `Invalid value for the ${definition.label} filter.` };
      items.push({ field, value });
    }
  }
  return { group: { operator: parsed.data.operator, items } };
}

export function readFilterTree(
  search: URLSearchParams,
  fields: readonly FilterField[],
  directory: string,
): FilterTreeState {
  const values = search.getAll('filters');
  if (values.length === 0) return { group: { operator: 'and', items: [] } };
  const [encoded] = values;
  if (values.length !== 1 || !encoded || encoded.length > 4096)
    return { error: invalidLink };
  try {
    const input: unknown = JSON.parse(encoded);
    return readGroup(
      input,
      new Map(fields.map((field) => [field.key, field])),
      directory,
      0,
      { remaining: maxFilterItems },
    );
  } catch (error) {
    if (error instanceof SyntaxError) return { error: invalidLink };
    throw error;
  }
}

export function serializeFilterTree(group: FilterGroup): string {
  return group.items.length || group.operator === 'or'
    ? JSON.stringify(group)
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
      count + 1 + ('operator' in item ? countFilterItems(item) : 0),
    0,
  );
}
