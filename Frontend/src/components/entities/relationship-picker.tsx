import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { useState } from 'react';
import type { SelectInstance } from 'react-select';

import { EntityLookup } from './entity-lookup';

export function RelationshipPicker<
  T extends { id: number; name: string },
  TKey extends QueryKey,
>({
  label,
  plural,
  name,
  onBlur,
  selectRef,
  onChange,
  queryOptions,
  value,
  fieldError,
  disabled = false,
}: {
  label: string;
  plural: string;
  name: string;
  onBlur: () => void;
  selectRef: (instance: SelectInstance<T> | null) => void;
  onChange: (value: T | null) => void;
  queryOptions: (name: string) => UseQueryOptions<T[], Error, T[], TKey>;
  value: T | null;
  fieldError?: string | undefined;
  disabled?: boolean;
}) {
  const [lookup, setLookup] = useState<string | null>(null);
  const result = useQuery({
    ...queryOptions(lookup ?? ''),
    enabled: lookup !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <EntityLookup
      label={label}
      plural={plural}
      selected={value}
      query={lookup}
      pending={result.isFetching}
      error={result.error}
      results={result.data}
      onSearch={(name) => {
        if (name === lookup) void result.refetch();
        else setLookup(name);
      }}
      onSelect={(option) => {
        onChange(option);
        setLookup(null);
      }}
      name={name}
      onBlur={onBlur}
      selectRef={selectRef}
      fieldError={fieldError}
      disabled={disabled}
    />
  );
}
