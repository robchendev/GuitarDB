import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import type { RelationshipOption } from '@/lib/entities/get-lookup-options';

import { guitarFieldLabels } from '../constants/field-labels';
import type { Values } from '../types/editor';

export function GuitarRelationshipField<TQueryKey extends QueryKey>({
  relationship,
  queryOptions,
  status,
}: {
  relationship: 'brand' | 'luthier';
  status?: string | undefined;
  queryOptions: (
    name: string,
  ) => UseQueryOptions<
    RelationshipOption[],
    Error,
    RelationshipOption[],
    TQueryKey
  >;
}) {
  const { getValues, setValue } = useFormContext<Values>();
  const [lookup, setLookup] = useState<string | null>(null);
  const [selected, setSelected] = useState<RelationshipOption | null>(() => {
    const id = getValues(`${relationship}Id`);
    const revisionId = getValues(`${relationship}RevisionId`);
    return id === null && revisionId === null
      ? null
      : { id, revisionId, name: getValues(`${relationship}Search`), status };
  });
  const result = useQuery({
    ...queryOptions(lookup ?? ''),
    enabled: lookup !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <EntityLookup
      label={guitarFieldLabels[relationship]}
      plural={`${relationship}s`}
      selected={selected}
      query={lookup}
      pending={result.isFetching}
      error={result.error}
      results={result.data}
      onSearch={(name) => {
        if (name === lookup) void result.refetch();
        else setLookup(name);
      }}
      onSelect={(option) => {
        setSelected(option);
        setValue(`${relationship}Id`, option?.id ?? null, {
          shouldDirty: true,
        });
        setValue(`${relationship}RevisionId`, option?.revisionId ?? null, {
          shouldDirty: true,
        });
        setValue(`${relationship}Search`, option?.name ?? '');
        setLookup(null);
      }}
    />
  );
}
