import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';

import { booleanFilterMatchLabels } from '@/config/filter-match-labels';
import { getLookupOptionsQueryOptions } from '@/lib/entities/get-lookup-options';
import type {
  FilterField,
  FilterOption,
  FilterOptionsProps,
  FilterValue,
} from '@/types/entity-filters';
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
    const chosen = selected.data?.find((option) => option.id === value);
    return children({
      results: results.data?.flatMap(({ id, name, brand }) =>
        id === null ? [] : [{ id, name, brand }],
      ),
      name: chosen?.brand ? `${chosen.brand} - ${chosen.name}` : chosen?.name,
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
    const source = useQuery({
      ...queryOptions(),
      enabled: open || value !== null,
    });
    const options = source.data === undefined ? undefined : read(source.data);
    const refresh = () => void source.refetch();
    return children({
      results:
        query === null
          ? undefined
          : options?.filter((option) => matchesLookup(option, query)),
      name: options?.find((option) => option.id === value)?.name,
      pending: source.isFetching,
      error: source.error,
      selectedError: value === null ? null : source.error,
      selectedResolved: source.isSuccess,
      refresh,
      retry: refresh,
    });
  }

  return {
    key,
    label,
    valueType,
    quick,
    Options: CachedOptions,
    fixedChoices: true,
    searchableChoices: true,
  };
}

export function choiceFilter(
  key: string,
  label: string,
  labels: Readonly<Record<number, string>>,
  valueType: 'enum' | 'enumSet' = 'enum',
): FilterField {
  return {
    ...staticFilter(
      key,
      label,
      valueType,
      Object.entries(labels).map(([id, name]) => ({ id: Number(id), name })),
    ),
    fixedChoices: true,
  };
}

export function booleanFilter(
  key: string,
  label: string,
  matchLabels: NonNullable<
    FilterField['matchLabels']
  > = booleanFilterMatchLabels,
): FilterField {
  return {
    ...staticFilter(key, label, 'boolean', [
      { id: true, name: 'Yes' },
      { id: false, name: 'No' },
    ]),
    matchLabels,
  };
}

export function numberFilter(
  key: string,
  label: string,
  integer = false,
): FilterField {
  return staticFilter(key, label, integer ? 'integer' : 'number', []);
}

function staticFilter(
  key: string,
  label: string,
  valueType: FilterField['valueType'],
  values: { id: FilterValue; name: string }[],
): FilterField {
  function Options({ query, value, children }: FilterOptionsProps) {
    const options: FilterOption[] = values.flatMap(({ id, name }) =>
      typeof id === 'number' || typeof id === 'string' ? [{ id, name }] : [],
    );
    return children({
      results:
        query === null
          ? undefined
          : options.filter((option) => matchesLookup(option, query)),
      name: values.find((option) => option.id === value)?.name,
      pending: false,
      error: null,
      selectedError: null,
      selectedResolved: true,
    });
  }
  return { key, label, valueType, values, showIds: false, Options };
}

export function productFilter<TData, TKey extends QueryKey>(
  key: string,
  label: string,
  queryOptions: (name: string) => UseQueryOptions<TData, Error, TData, TKey>,
  read: (data: TData) => readonly FilterOption[],
): FilterField {
  function Options({ open, query, value, children }: FilterOptionsProps) {
    const results = useQuery({
      ...queryOptions(query ?? ''),
      enabled: open && query !== null,
    });
    const selected = useQuery({
      ...queryOptions(`#${value}`),
      enabled: value !== null,
    });
    return children({
      results: results.data === undefined ? undefined : [...read(results.data)],
      name:
        selected.data === undefined
          ? undefined
          : read(selected.data).find((option) => option.id === value)?.name,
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
  return { key, label, valueType: 'id', Options };
}
