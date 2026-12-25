import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { EntityLookup } from '@/components/entities/entity-lookup';
import {
  getCountryLookupQueryOptions,
  type Country,
} from '@/lib/catalog/get-countries';

export function CountrySelect({
  label,
  hint,
  value,
  selectedCountry,
  onChange,
  disabled = false,
}: {
  label: string;
  hint?: string;
  value: string | null;
  selectedCountry?: Country | null;
  onChange: (id: string | null) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const [selection, setSelection] = useState<Country | null>(
    selectedCountry ?? null,
  );
  const result = useQuery({
    ...getCountryLookupQueryOptions(query ?? ''),
    enabled: query !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <EntityLookup
      label={label}
      hint={hint}
      plural="countries"
      selected={selection?.id === value ? selection : null}
      onSelect={(country) => {
        setSelection(country);
        onChange(country?.id ?? null);
        setQuery(null);
      }}
      query={query}
      onSearch={(search) => {
        if (search === query) void result.refetch();
        else setQuery(search);
      }}
      results={result.data}
      pending={result.isFetching}
      error={result.error}
      disabled={disabled}
    />
  );
}
