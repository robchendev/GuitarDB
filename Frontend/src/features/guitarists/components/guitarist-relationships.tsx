import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import { entityFieldHints } from '@/constants/entity-field-hints';
import { getBrandsQueryOptions } from '@/lib/catalog/get-brands';
import { getGuitarsQueryOptions } from '@/lib/catalog/get-guitars';
import { getLuthiersQueryOptions } from '@/lib/catalog/get-luthiers';
import type { RelationshipOption } from '@/lib/catalog/get-lookup-options';
import type { RevisionDependency } from '@/types/revisions';
import { lookupKey, lookupLabel } from '@/utils/lookup';

import { guitaristFieldLabels } from '../constants/field-labels';
import type { Values } from '../types/editor';
import type { Guitarist } from '../types/guitarist';

import { GuitaristLinkList } from './guitarist-link-list';

type SelectedEntry = RelationshipOption & { removed: boolean };

function RelationshipList<TKey extends QueryKey>({
  label,
  hint,
  singular,
  initial,
  queryOptions,
  onChange,
  extra,
  error,
}: {
  label: string;
  hint: string;
  singular: string;
  initial: RelationshipOption[];
  queryOptions: (
    name: string,
  ) => UseQueryOptions<RelationshipOption[], Error, RelationshipOption[], TKey>;
  onChange: (items: RelationshipOption[]) => void;
  extra?: (item: {
    id: number | null;
    revisionId?: number | null;
    name: string;
    status?: string | undefined;
  }) => ReactNode;
  error?: string | undefined;
}) {
  const [selected, setSelected] = useState<SelectedEntry[]>(() =>
    initial.map((item) => ({ ...item, removed: false })),
  );
  const selectedIds = useMemo(
    () => new Set(selected.filter((item) => !item.removed).map(lookupKey)),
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
        hint={hint}
        plural={label.toLowerCase()}
        selected={null}
        query={query}
        onSearch={(name) => {
          if (name === query) void result.refetch();
          else setQuery(name);
        }}
        results={result.data}
        isOptionDisabled={(item) => selectedIds.has(lookupKey(item))}
        pending={result.isFetching}
        error={result.error}
        placeholder={`Search ${singular} by name, #ID or rID...`}
        onSelect={(item) => {
          if (item && !selectedIds.has(lookupKey(item))) {
            const existing = selected.some(
              (current) => lookupKey(current) === lookupKey(item),
            );
            update(
              existing
                ? selected.map((current) =>
                    lookupKey(current) === lookupKey(item)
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
          onRemove={(entry) =>
            update(
              selected.map((item) =>
                lookupKey(item) === lookupKey(entry)
                  ? { ...item, removed: true }
                  : item,
              ),
            )
          }
          onRestore={(entry) =>
            update(
              selected.map((item) =>
                lookupKey(item) === lookupKey(entry)
                  ? { ...item, removed: false }
                  : item,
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
  dependencies,
}: {
  initial: Guitarist | null;
  dependencies: RevisionDependency[];
}) {
  const {
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<Values>();
  const guitars = useWatch({ control, name: 'guitars' });
  const pendingGuitars = useWatch({ control, name: 'pendingGuitars' });
  const rememberedFlags = useRef(new Map<string, boolean>());
  const guitarFlags = useMemo(
    () =>
      new Map<string, boolean>([
        ...guitars.map(
          (guitar) => [`e${guitar.guitarId}`, guitar.isPrimary] as const,
        ),
        ...pendingGuitars.map(
          (guitar) => [`r${guitar.revisionId}`, guitar.isPrimary] as const,
        ),
      ]),
    [guitars, pendingGuitars],
  );
  const pending = (field: string): RelationshipOption[] =>
    dependencies
      .filter((item) => item.field === field)
      .map((item) => ({
        id: null,
        revisionId: item.revisionId,
        name: item.name,
        status: item.status,
      }));
  return (
    <>
      <RelationshipList
        label={guitaristFieldLabels.guitars}
        hint={entityFieldHints.guitarist.guitars}
        singular="guitar"
        initial={[
          ...(initial?.guitars ?? []).map((item) => ({
            ...item,
            revisionId: null,
          })),
          ...pending('guitars'),
        ]}
        queryOptions={getGuitarsQueryOptions}
        onChange={(items) => {
          const current = new Map<string, boolean>([
            ...getValues('guitars').map(
              (g) => [`e${g.guitarId}`, g.isPrimary] as const,
            ),
            ...getValues('pendingGuitars').map(
              (g) => [`r${g.revisionId}`, g.isPrimary] as const,
            ),
          ]);
          for (const [key, primary] of current)
            rememberedFlags.current.set(key, primary);
          const nextIds = new Set(items.map(lookupKey));
          const restored = items.find(
            (item) =>
              !current.has(lookupKey(item)) &&
              rememberedFlags.current.get(lookupKey(item)),
          );
          const primary =
            [...current].find(
              ([key, primary]) => primary && nextIds.has(key),
            )?.[0] ??
            (restored && lookupKey(restored));
          setValue(
            'guitars',
            items.flatMap((item) =>
              item.id === null
                ? []
                : [
                    {
                      guitarId: item.id,
                      isPrimary: lookupKey(item) === primary,
                    },
                  ],
            ),
            { shouldDirty: true },
          );
          setValue(
            'pendingGuitars',
            items.flatMap((item) =>
              item.revisionId === null
                ? []
                : [
                    {
                      revisionId: item.revisionId,
                      isPrimary: lookupKey(item) === primary,
                    },
                  ],
            ),
            { shouldDirty: true },
          );
        }}
        extra={(item) => (
          <label>
            <input
              type="checkbox"
              aria-label={`Primary guitar: ${lookupLabel(item)}`}
              checked={guitarFlags.get(lookupKey(item)) ?? false}
              onChange={(event) => {
                setValue(
                  'guitars',
                  guitars.map((guitar) => ({
                    ...guitar,
                    isPrimary:
                      item.id !== null &&
                      guitar.guitarId === item.id &&
                      event.target.checked,
                  })),
                  { shouldDirty: true },
                );
                setValue(
                  'pendingGuitars',
                  pendingGuitars.map((guitar) => ({
                    ...guitar,
                    isPrimary:
                      guitar.revisionId === item.revisionId &&
                      event.target.checked,
                  })),
                  { shouldDirty: true },
                );
              }}
            />{' '}
            Primary
          </label>
        )}
        error={errors.guitars?.message ?? errors.guitars?.root?.message}
      />
      <RelationshipList
        label={guitaristFieldLabels.brands}
        hint={entityFieldHints.guitarist.brands}
        singular="brand"
        initial={[
          ...(initial?.brands ?? []).map((item) => ({
            ...item,
            revisionId: null,
          })),
          ...pending('brands'),
        ]}
        queryOptions={getBrandsQueryOptions}
        onChange={(items) => {
          setValue(
            'brandIds',
            items.flatMap((item) => (item.id === null ? [] : [item.id])),
            { shouldDirty: true },
          );
          setValue(
            'brandRevisionIds',
            items.flatMap((item) =>
              item.revisionId === null ? [] : [item.revisionId],
            ),
            { shouldDirty: true },
          );
        }}
        error={errors.brandIds?.message ?? errors.brandIds?.root?.message}
      />
      <RelationshipList
        label={guitaristFieldLabels.luthiers}
        hint={entityFieldHints.guitarist.luthiers}
        singular="luthier"
        initial={[
          ...(initial?.luthiers ?? []).map((item) => ({
            ...item,
            revisionId: null,
          })),
          ...pending('luthiers'),
        ]}
        queryOptions={getLuthiersQueryOptions}
        onChange={(items) => {
          setValue(
            'luthierIds',
            items.flatMap((item) => (item.id === null ? [] : [item.id])),
            { shouldDirty: true },
          );
          setValue(
            'luthierRevisionIds',
            items.flatMap((item) =>
              item.revisionId === null ? [] : [item.revisionId],
            ),
            { shouldDirty: true },
          );
        }}
        error={errors.luthierIds?.message ?? errors.luthierIds?.root?.message}
      />
    </>
  );
}
