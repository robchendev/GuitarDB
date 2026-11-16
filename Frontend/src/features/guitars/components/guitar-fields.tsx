import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { getLuthiersQueryOptions } from '@/lib/catalog/get-luthiers';

import type { Values } from '../types/editor';

export function GuitarFields() {
  const { getValues, setValue } = useFormContext<Values>();
  const [lookup, setLookup] = useState<string | null>(null);
  const [selected, setSelected] = useState(() => {
    const id = getValues('luthierId');
    return id === null ? null : { id, name: getValues('luthierSearch') };
  });
  const result = useQuery({
    ...getLuthiersQueryOptions(lookup ?? ''),
    enabled: lookup !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <EntityLookup
      label="Luthier"
      plural="luthiers"
      selected={selected}
      query={lookup}
      pending={result.isFetching}
      error={result.error}
      results={result.data}
      onSearch={(name) => {
        if (name === lookup) void result.refetch();
        else setLookup(name);
      }}
      onSelect={(luthier) => {
        setSelected(luthier);
        setValue('luthierId', luthier?.id ?? null, { shouldDirty: true });
        setValue('luthierSearch', luthier?.name ?? '');
        setLookup(null);
      }}
    />
  );
}
