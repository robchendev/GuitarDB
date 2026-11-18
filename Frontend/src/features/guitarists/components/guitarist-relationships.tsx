import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import { getBrandsQueryOptions } from '@/lib/catalog/get-brands';
import { getGuitarsQueryOptions } from '@/lib/catalog/get-guitars';
import { getLuthiersQueryOptions } from '@/lib/catalog/get-luthiers';
import { lookupLabel } from '@/utils/lookup';

import { guitaristFieldLabels } from '../constants/field-labels';
import type { Values } from '../types/editor';
import type { Guitarist } from '../types/guitarist';

import { GuitaristLinkList } from './guitarist-link-list';

type SelectedEntry = LookupOption & { removed: boolean };

function RelationshipList<TKey extends QueryKey>({
  label,
  singular,
  initial,
  queryOptions,
  onChange,
  extra,
  error,
}: {
  label: string;
  singular: string;
  initial: LookupOption[];
  queryOptions: (
    name: string,
  ) => UseQueryOptions<LookupOption[], Error, LookupOption[], TKey>;
  onChange: (items: LookupOption[]) => void;
  extra?: (item: LookupOption) => ReactNode;
  error?: string | undefined;
}) {
  const [selected, setSelected] = useState<SelectedEntry[]>(() =>
    initial.map((item) => ({ ...item, removed: false })),
  );
  const selectedIds = useMemo(
    () =>
      new Set(selected.filter((item) => !item.removed).map((item) => item.id)),
    [selected],
  );
  const [query, setQuery] = useState<string | null>(null);
  const result = useQuery({
    ...queryOptions(query ?? ''),
    enabled: query !== null,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const update = (items: SelectedEntry[]) => {
    setSelected(items);
    onChange(items.filter((item) => !item.removed));
  };
  return (
    <fieldset>
      <legend>{label}</legend>
      <EntityLookup
        label={`Add ${singular}`}
        plural={label.toLowerCase()}
        selected={null}
        query={query}
        onSearch={(name) => {
          if (name === query) void result.refetch();
          else setQuery(name);
        }}
        results={result.data}
        isOptionDisabled={(item) => selectedIds.has(item.id)}
        pending={result.isFetching}
        error={result.error}
        placeholder={`Search ${singular} by name or #ID...`}
        onSelect={(item) => {
          if (item && !selectedIds.has(item.id)) {
            const existing = selected.some((current) => current.id === item.id);
            update(
              existing
                ? selected.map((current) =>
                    current.id === item.id
                      ? { ...current, name: item.name, removed: false }
                      : current,
                  )
                : [...selected, { ...item, removed: false }],
            );
          }
          setQuery(null);
        }}
      />
      {selected.length > 0 && (
        <GuitaristLinkList
          entries={selected}
          label={label}
          extra={extra}
          onRemove={(id) =>
            update(
              selected.map((item) =>
                item.id === id ? { ...item, removed: true } : item,
              ),
            )
          }
          onRestore={(id) =>
            update(
              selected.map((item) =>
                item.id === id ? { ...item, removed: false } : item,
              ),
            )
          }
        />
      )}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}

export function GuitaristRelationships({
  initial,
}: {
  initial: Guitarist | null;
}) {
  const {
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<Values>();
  const guitars = useWatch({ control, name: 'guitars' });
  const rememberedFlags = useRef(new Map<number, boolean>());
  const guitarFlags = useMemo(
    () => new Map(guitars.map((guitar) => [guitar.guitarId, guitar.isPrimary])),
    [guitars],
  );
  return (
    <>
      <RelationshipList
        label={guitaristFieldLabels.guitars}
        singular="guitar"
        initial={initial?.guitars ?? []}
        queryOptions={getGuitarsQueryOptions}
        onChange={(items) => {
          const currentGuitars = getValues('guitars');
          const current = new Map(
            currentGuitars.map((guitar) => [guitar.guitarId, guitar.isPrimary]),
          );
          for (const guitar of currentGuitars)
            rememberedFlags.current.set(guitar.guitarId, guitar.isPrimary);
          const nextIds = new Set(items.map((item) => item.id));
          const primaryId =
            currentGuitars.find(
              (guitar) => guitar.isPrimary && nextIds.has(guitar.guitarId),
            )?.guitarId ??
            items.find(
              (item) =>
                !current.has(item.id) && rememberedFlags.current.get(item.id),
            )?.id;
          setValue(
            'guitars',
            items.map((item) => ({
              guitarId: item.id,
              isPrimary: item.id === primaryId,
            })),
            { shouldDirty: true },
          );
        }}
        extra={(item) => (
          <label>
            <input
              type="checkbox"
              aria-label={`Primary guitar: ${lookupLabel(item)}`}
              checked={guitarFlags.get(item.id) ?? false}
              onChange={(event) =>
                setValue(
                  'guitars',
                  guitars.map((guitar) => ({
                    ...guitar,
                    isPrimary:
                      guitar.guitarId === item.id && event.target.checked,
                  })),
                  { shouldDirty: true },
                )
              }
            />{' '}
            Primary
          </label>
        )}
        error={errors.guitars?.message ?? errors.guitars?.root?.message}
      />
      <RelationshipList
        label={guitaristFieldLabels.brands}
        singular="brand"
        initial={initial?.brands ?? []}
        queryOptions={getBrandsQueryOptions}
        onChange={(items) =>
          setValue(
            'brandIds',
            items.map((item) => item.id),
            { shouldDirty: true },
          )
        }
        error={errors.brandIds?.message ?? errors.brandIds?.root?.message}
      />
      <RelationshipList
        label={guitaristFieldLabels.luthiers}
        singular="luthier"
        initial={initial?.luthiers ?? []}
        queryOptions={getLuthiersQueryOptions}
        onChange={(items) =>
          setValue(
            'luthierIds',
            items.map((item) => item.id),
            { shouldDirty: true },
          )
        }
        error={errors.luthierIds?.message ?? errors.luthierIds?.root?.message}
      />
    </>
  );
}
