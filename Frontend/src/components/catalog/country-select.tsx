import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';

import { QueryFeedback } from '@/components/entities/query-feedback';
import field from '@/components/ui/form/field.module.css';
import {
  getCountriesQueryOptions,
  type Country,
} from '@/lib/catalog/get-countries';

export function CountrySelect({
  label = 'Country',
  value,
  selectedCountry,
  onChange,
}: {
  label?: string;
  value: string | null;
  selectedCountry?: Country | null;
  onChange: (id: string | null) => void;
}) {
  const id = useId();
  const result = useQuery(getCountriesQueryOptions());
  const countries = result.data ?? [];
  return (
    <div className={field.control}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        className={field.input}
        value={value ?? ''}
        disabled={!result.data}
        onChange={(event) => onChange(event.target.value || null)}
      >
        <option value="">Not specified</option>
        {selectedCountry &&
          !countries.some((country) => country.id === selectedCountry.id) && (
            <option value={selectedCountry.id}>{selectedCountry.name}</option>
          )}
        {countries.map((country) => (
          <option key={country.id} value={country.id}>
            {country.name}
          </option>
        ))}
      </select>
      <QueryFeedback query={result} loading="Loading countries..." />
    </div>
  );
}
