import { z } from 'zod';

import { routeId } from '@/utils/pagination';

export const guitarFilterDefinitions = [
  { key: 'brandId', label: 'Brand', entity: 'brands' },
  { key: 'luthierId', label: 'Luthier', entity: 'luthiers' },
] as const;

export type GuitarFilterDefinition = (typeof guitarFilterDefinitions)[number];
const conditionSchema = z.strictObject({
  field: z.enum(guitarFilterDefinitions.map(({ key }) => key)),
  value: z.int().positive().max(2_147_483_647),
});
const groupSchema = z.strictObject({
  operator: z.enum(['and', 'or']),
  items: z.array(z.unknown()),
});

export type GuitarFilterCondition = z.infer<typeof conditionSchema>;
export type GuitarFilterGroup = {
  operator: z.infer<typeof groupSchema>['operator'];
  items: (GuitarFilterCondition | GuitarFilterGroup)[];
};

export const maxFilterDepth = 3;
export const maxFilterItems = 32;
export const emptyFilterQuery = Object.fromEntries(
  ['filters', 'match', ...guitarFilterDefinitions.map(({ key }) => key)].map(
    (key) => [key, ''],
  ),
);

function readGroup(
  input: unknown,
  depth: number,
  budget: { remaining: number },
): GuitarFilterGroup | null {
  const parsed = groupSchema.safeParse(input);
  if (
    !parsed.success ||
    depth > maxFilterDepth ||
    parsed.data.items.length > budget.remaining
  )
    return null;

  const items: GuitarFilterGroup['items'] = [];
  for (const raw of parsed.data.items) {
    if (--budget.remaining < 0) return null;
    const condition = conditionSchema.safeParse(raw);
    const item = condition.success
      ? condition.data
      : readGroup(raw, depth + 1, budget);
    if (!item) return null;
    items.push(item);
  }
  return { operator: parsed.data.operator, items };
}

export function readGuitarFilters(
  search: URLSearchParams,
): GuitarFilterGroup | null {
  const encoded = search.get('filters');
  if (encoded !== null) {
    if (
      encoded.length > 4096 ||
      search.get('match') === 'any' ||
      guitarFilterDefinitions.some(({ key }) => search.has(key))
    )
      return null;
    try {
      const input: unknown = JSON.parse(encoded);
      return readGroup(input, 0, { remaining: maxFilterItems });
    } catch (error) {
      if (error instanceof SyntaxError) return null;
      throw error;
    }
  }

  return {
    operator: search.get('match') === 'any' ? 'or' : 'and',
    items: guitarFilterDefinitions.flatMap(({ key }) => {
      const value = routeId(search.get(key) ?? undefined);
      return value === null ? [] : [{ field: key, value }];
    }),
  };
}

export function guitarFilterQuery(
  group: GuitarFilterGroup,
): Record<string, string> {
  const query: Record<string, string> = {};
  for (const item of group.items) {
    if ('operator' in item || Object.hasOwn(query, item.field))
      return { filters: JSON.stringify(group) };
    query[item.field] = String(item.value);
  }
  if (group.operator === 'or') query.match = 'any';
  return query;
}

export function countFilterItems(group: GuitarFilterGroup): number {
  return group.items.reduce(
    (count, item) =>
      count + 1 + ('operator' in item ? countFilterItems(item) : 0),
    0,
  );
}
