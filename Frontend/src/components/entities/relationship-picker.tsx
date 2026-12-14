import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { useState } from 'react';

import { EntityLookup } from './entity-lookup';

export function RelationshipPicker<
  T extends { id: number; name: string },
  TKey extends QueryKey,
>({
  label,
  plural,
  value,
  onChange,
  queryOptions,
  fieldError,
}: {
  label: string;
  plural: string;
  value: T | null;
  onChange: (value: T | null) => void;
  queryOptions: (name: string) => UseQueryOptions<T[], Error, T[], TKey>;
  fieldError?: string | undefined;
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
      fieldError={fieldError}
      results={result.data}
      onSearch={(name) => {
        if (name === lookup) void result.refetch();
        else setLookup(name);
      }}
      onSelect={(option) => {
        onChange(option);
        setLookup(null);
      }}
    />
  );
}
