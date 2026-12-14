import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';

import { getCountriesQueryOptions } from '@/lib/catalog/get-countries';
import { getLookupOptionsQueryOptions } from '@/lib/catalog/get-lookup-options';
import type {
  FilterField,
  FilterOption,
  FilterOptionsProps,
} from '@/types/catalog-filters';
import { matchesLookup } from '@/utils/lookup';

export function relationshipFilter(
  key: string,
  label: string,
  entity: 'guitars' | 'brands' | 'luthiers',
  quick = false,
): FilterField {
  function RelationshipOptions({
    open,
    query,
    value,
    children,
  }: FilterOptionsProps) {
    const results = useQuery({
      ...getLookupOptionsQueryOptions(entity, query ?? '', true),
      enabled: open && query !== null,
    });
    const selected = useQuery({
      ...getLookupOptionsQueryOptions(entity, `#${value}`, true),
      enabled: value !== null,
    });
    return children({
      results: results.data?.flatMap(({ id, name, brand }) =>
        id === null ? [] : [{ id, name, brand }],
      ),
      name: selected.data?.find((option) => option.id === value)?.name,
      pending: results.isFetching,
      error: results.error,
      selectedError: selected.error,
      selectedResolved: selected.isSuccess,
      retry: () => {
        if (results.isError) void results.refetch();
        if (selected.isError) void selected.refetch();
      },
    });
  }

  return { key, label, valueType: 'id', quick, Options: RelationshipOptions };
}

export function cachedFilter<TData, TKey extends QueryKey>(
  key: string,
  label: string,
  valueType: FilterField['valueType'],
  queryOptions: () => UseQueryOptions<TData, Error, TData, TKey>,
  read: (data: TData) => readonly FilterOption[],
  quick = false,
): FilterField {
  function CachedOptions({ open, query, value, children }: FilterOptionsProps) {
    const catalog = useQuery({
      ...queryOptions(),
      enabled: open || value !== null,
    });
    const options = catalog.data === undefined ? undefined : read(catalog.data);
    const refresh = () => void catalog.refetch();
    return children({
      results:
        query === null
          ? undefined
          : options?.filter((option) => matchesLookup(option, query)),
      name: options?.find((option) => option.id === value)?.name,
      pending: catalog.isFetching,
      error: catalog.error,
      selectedError: value === null ? null : catalog.error,
      selectedResolved: catalog.isSuccess,
      refresh,
      retry: refresh,
    });
  }

  return { key, label, valueType, quick, Options: CachedOptions };
}

export const countryFilter = cachedFilter(
  'countryId',
  'Country',
  'country',
  getCountriesQueryOptions,
  (countries) => countries,
  true,
);
