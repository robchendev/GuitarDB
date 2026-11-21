import { routeId } from '@/utils/pagination';

export const guitarFilterDefinitions = [
  { key: 'brandId', label: 'Brand', entity: 'brands' },
  { key: 'luthierId', label: 'Luthier', entity: 'luthiers' },
] as const;

export type GuitarFilterDefinition = (typeof guitarFilterDefinitions)[number];
export type GuitarFilterParams = Partial<
  Record<GuitarFilterDefinition['key'], number>
> & { match?: 'all' | 'any' };

export function readGuitarFilters(search: URLSearchParams): GuitarFilterParams {
  const filters: GuitarFilterParams = {};
  for (const { key } of guitarFilterDefinitions) {
    const id = routeId(search.get(key) ?? undefined);
    if (id !== null) filters[key] = id;
  }
  if (search.get('match') === 'any') filters.match = 'any';
  return filters;
}
