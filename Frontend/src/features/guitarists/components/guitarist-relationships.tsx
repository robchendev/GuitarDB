import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query';
import {
  Fragment,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { EntityLookup } from '@/components/entities/entity-lookup';
import fieldStyles from '@/components/ui/form/field.module.css';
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
import styles from './guitarist-link-list.module.css';

type DatedEntry = RelationshipOption & {
  startDate: string | null;
  endDate: string | null;
};
type SelectedEntry = DatedEntry & { removed: boolean };

function RelationshipList<TKey extends QueryKey>({
  label,
  hint,
  singular,
  initial,
  queryOptions,
  onChange,
  extra,
  error,
  dateError,
}: {
  label: string;
  hint: string;
  singular: string;
  initial: DatedEntry[];
  queryOptions: (
    name: string,
  ) => UseQueryOptions<RelationshipOption[], Error, RelationshipOption[], TKey>;
  onChange: (items: DatedEntry[]) => void;
  extra?: (item: {
    id: number | null;
    revisionId?: number | null;
    name: string;
    status?: string | undefined;
  }) => ReactNode;
  error?: string | undefined;
  dateError: (
    item: { id: number | null; revisionId?: number | null },
    field: 'startDate' | 'endDate',
  ) => string | undefined;
}) {
  const [selected, setSelected] = useState<SelectedEntry[]>(() =>
    initial.map((item) => ({ ...item, removed: false })),
  );
  const dateId = useId();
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

  const placeholder =
    singular === 'guitar'
      ? `Search ${singular} by name, brand, #ID or rID...`
      : `Search ${singular} by name, #ID or rID...`;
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
        placeholder={placeholder}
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
                : [
                    ...selected,
                    { ...item, startDate: null, endDate: null, removed: false },
                  ],
            );
          }
          setQuery(null);
        }}
      />
      {selected.length > 0 && (
        <GuitaristLinkList
          entries={selected}
          label={label}
          extra={(entry) => {
            const selectedEntry = selected.find(
              (item) => lookupKey(item) === lookupKey(entry),
            );
            if (!selectedEntry) return null;
            return (
              <>
                {extra?.(entry)}
                <div className={styles.dateRange}>
                  {(['startDate', 'endDate'] as const).map((field) => {
                    const id = `${dateId}-${lookupKey(entry)}-${field}`;
                    const label =
                      field === 'startDate' ? 'Start date' : 'End date';
                    const fieldError = dateError(entry, field);
                    return (
                      <Fragment key={field}>
                        {field === 'endDate' && <span>to</span>}
                        <div className={fieldStyles.control}>
                          <input
                            id={id}
                            className={fieldStyles.input}
                            type="date"
                            min="0001-01-01"
                            max="9999-12-31"
                            aria-label={`${label}: ${lookupLabel(entry)}`}
                            aria-invalid={Boolean(fieldError || error)}
                            aria-describedby={
                              fieldError
                                ? `${id}-error`
                                : error
                                  ? `${dateId}-error`
                                  : undefined
                            }
                            value={selectedEntry[field] ?? ''}
                            onChange={(event) =>
                              update(
                                selected.map((item) =>
                                  lookupKey(item) === lookupKey(entry)
                                    ? {
                                        ...item,
                                        [field]: event.target.value || null,
                                      }
                                    : item,
                                ),
                              )
                            }
                          />
                          {fieldError && (
                            <p id={`${id}-error`} role="alert">
                              {fieldError}
                            </p>
                          )}
                        </div>
                      </Fragment>
                    );
                  })}
                </div>
              </>
            );
          }}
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
      {error && (
        <p id={`${dateId}-error`} role="alert">
          {error}
        </p>
      )}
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
  const pending = (field: string): DatedEntry[] =>
    dependencies
      .filter((item) => item.field === field)
      .map((item) => ({
        id: null,
        revisionId: item.revisionId,
        name: item.name,
        status: item.status,
        startDate: item.startDate,
        endDate: item.endDate,
      }));
  const dateError = (
    collection: 'guitars' | 'brands' | 'luthiers',
    item: { id: number | null; revisionId?: number | null },
    field: 'startDate' | 'endDate',
  ) => {
    const pendingCollection = {
      guitars: 'pendingGuitars',
      brands: 'pendingBrands',
      luthiers: 'pendingLuthiers',
    } as const;
    const pendingField = pendingCollection[collection];
    if (item.id === null) {
      const index = getValues(pendingField).findIndex(
        (link) => link.revisionId === item.revisionId,
      );
      return errors[pendingField]?.[index]?.[field]?.message;
    }
    const index = getValues(collection).findIndex(
      (link) =>
        ('guitarId' in link
          ? link.guitarId
          : 'brandId' in link
            ? link.brandId
            : link.luthierId) === item.id,
    );
    return errors[collection]?.[index]?.[field]?.message;
  };
  return (
    <>
      <RelationshipList
        label={guitaristFieldLabels.guitars}
        hint={entityFieldHints.guitarist.guitars}
        singular="guitar"
        dateError={(item, field) => dateError('guitars', item, field)}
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
                      startDate: item.startDate,
                      endDate: item.endDate,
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
                      startDate: item.startDate,
                      endDate: item.endDate,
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
        error={
          errors.guitars?.message ??
          errors.guitars?.root?.message ??
          errors.pendingGuitars?.message ??
          errors.pendingGuitars?.root?.message
        }
      />
      <RelationshipList
        label={guitaristFieldLabels.brands}
        hint={entityFieldHints.guitarist.brands}
        singular="brand"
        dateError={(item, field) => dateError('brands', item, field)}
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
            'brands',
            items.flatMap((item) =>
              item.id === null
                ? []
                : [
                    {
                      brandId: item.id,
                      startDate: item.startDate,
                      endDate: item.endDate,
                    },
                  ],
            ),
            { shouldDirty: true },
          );
          setValue(
            'pendingBrands',
            items.flatMap((item) =>
              item.revisionId === null
                ? []
                : [
                    {
                      revisionId: item.revisionId,
                      startDate: item.startDate,
                      endDate: item.endDate,
                    },
                  ],
            ),
            { shouldDirty: true },
          );
        }}
        error={
          errors.brands?.message ??
          errors.brands?.root?.message ??
          errors.pendingBrands?.message ??
          errors.pendingBrands?.root?.message
        }
      />
      <RelationshipList
        label={guitaristFieldLabels.luthiers}
        hint={entityFieldHints.guitarist.luthiers}
        singular="luthier"
        dateError={(item, field) => dateError('luthiers', item, field)}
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
            'luthiers',
            items.flatMap((item) =>
              item.id === null
                ? []
                : [
                    {
                      luthierId: item.id,
                      startDate: item.startDate,
                      endDate: item.endDate,
                    },
                  ],
            ),
            { shouldDirty: true },
          );
          setValue(
            'pendingLuthiers',
            items.flatMap((item) =>
              item.revisionId === null
                ? []
                : [
                    {
                      revisionId: item.revisionId,
                      startDate: item.startDate,
                      endDate: item.endDate,
                    },
                  ],
            ),
            { shouldDirty: true },
          );
        }}
        error={
          errors.luthiers?.message ??
          errors.luthiers?.root?.message ??
          errors.pendingLuthiers?.message ??
          errors.pendingLuthiers?.root?.message
        }
      />
    </>
  );
}
