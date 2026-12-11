import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { QueryFeedback } from '@/components/entities/query-feedback';
import {
  getCountriesQueryOptions,
  type Country,
} from '@/lib/catalog/get-countries';
import { matchesLookup } from '@/utils/lookup';

export function CountrySelect({
  label,
  hint,
  value,
  selectedCountry,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string | null;
  selectedCountry?: Country | null;
  onChange: (id: string | null) => void;
}) {
  const [query, setQuery] = useState('');
  const result = useQuery(getCountriesQueryOptions());
  const countries =
    selectedCountry &&
    !result.data?.some((country) => country.id === selectedCountry.id)
      ? [selectedCountry, ...(result.data ?? [])]
      : (result.data ?? []);
  return (
    <div>
      <EntityLookup
        label={label}
        hint={hint}
        plural="countries"
        placeholder="Search country by name or #ID..."
        selected={countries.find((country) => country.id === value) ?? null}
        onSelect={(country) => onChange(country?.id ?? null)}
        query={query}
        onSearch={setQuery}
        results={countries.filter((country) => matchesLookup(country, query))}
        pending={result.isFetching}
        error={null}
        disabled={!result.data}
      />
      <QueryFeedback query={result} loading="Loading countries..." />
    </div>
  );
}
