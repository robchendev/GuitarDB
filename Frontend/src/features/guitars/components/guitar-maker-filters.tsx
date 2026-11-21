import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { SelectInstance } from 'react-select';

import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import actions from '@/components/ui/actions.module.css';
import { usePagination } from '@/hooks/use-pagination';
import { getLookupOptionsQueryOptions } from '@/lib/catalog/get-lookup-options';
import { routeId } from '@/utils/pagination';

import styles from './guitar-maker-filters.module.css';

function MakerFilter({
  label,
  entity,
  value,
  onChange,
}: {
  label: 'Brand' | 'Luthier';
  entity: 'brands' | 'luthiers';
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  const lookup = useRef<SelectInstance<LookupOption>>(null);
  const [query, setQuery] = useState<string | null>(null);
  const options = useQuery({
    ...getLookupOptionsQueryOptions(entity, query ?? '', true),
    enabled: query !== null,
  });
  const applied = useQuery({
    ...getLookupOptionsQueryOptions(entity, `#${value}`, true),
    enabled: value !== null,
  });
  const name = applied.data?.find((option) => option.id === value)?.name;
  return (
    <div>
      <EntityLookup<LookupOption>
        label={label}
        plural={entity}
        selectRef={(instance) => {
          lookup.current = instance;
        }}
        selected={value === null ? null : { id: value, name: name ?? label }}
        onSelect={(option) => onChange(option?.id ?? null)}
        query={query}
        onSearch={setQuery}
        results={options.data?.flatMap(({ id, name }) =>
          id === null ? [] : [{ id, name }],
        )}
        pending={options.isFetching}
        error={options.error}
        fieldError={
          value !== null
            ? (applied.error?.message ??
              (applied.isSuccess && name === undefined
                ? `${label} #${value} was not found.`
                : undefined))
            : undefined
        }
      />
      {value !== null && (
        <button
          className={`${actions.secondary} ${styles.clear}`}
          type="button"
          onClick={() => {
            lookup.current?.focus();
            onChange(null);
          }}
        >
          Clear {label.toLowerCase()} filter
        </button>
      )}
    </div>
  );
}

export function GuitarMakerFilters() {
  const { search, update } = usePagination();
  return (
    <fieldset className={styles.filters}>
      <legend>Filter by maker</legend>
      <MakerFilter
        label="Brand"
        entity="brands"
        value={routeId(search.get('brandId') ?? undefined)}
        onChange={(id) =>
          update({ brandId: id === null ? '' : String(id) }, true)
        }
      />
      <MakerFilter
        label="Luthier"
        entity="luthiers"
        value={routeId(search.get('luthierId') ?? undefined)}
        onChange={(id) =>
          update({ luthierId: id === null ? '' : String(id) }, true)
        }
      />
    </fieldset>
  );
}
