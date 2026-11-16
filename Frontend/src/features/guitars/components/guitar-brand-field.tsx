import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { getBrandsQueryOptions } from '@/lib/catalog/get-brands';

import type { Values } from '../types/editor';

export function GuitarBrandField() {
  const { getValues, setValue } = useFormContext<Values>();
  const [lookup, setLookup] = useState<string | null>(null);
  const [selected, setSelected] = useState(() => {
    const id = getValues('brandId');
    return id === null ? null : { id, name: getValues('brandSearch') };
  });
  const result = useQuery({
    ...getBrandsQueryOptions(lookup ?? ''),
    enabled: lookup !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <EntityLookup
      label="Brand"
      plural="brands"
      selected={selected}
      query={lookup}
      pending={result.isFetching}
      error={result.error}
      results={result.data}
      onSearch={(name) => {
        if (name === lookup) void result.refetch();
        else setLookup(name);
      }}
      onSelect={(brand) => {
        setSelected(brand);
        setValue('brandId', brand?.id ?? null, { shouldDirty: true });
        setValue('brandSearch', brand?.name ?? '');
        setLookup(null);
      }}
    />
  );
}
