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
import { getBrandsQueryOptions } from '@/lib/entities/get-brands';
import { getGuitarsQueryOptions } from '@/lib/entities/get-guitars';
import { getLuthiersQueryOptions } from '@/lib/entities/get-luthiers';
import type { RelationshipOption } from '@/lib/entities/get-lookup-options';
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
  extra?: (item: { id: number | null; name: string }) => ReactNode;
  error?: string | undefined;
  dateError: (
    item: { id: number | null },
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
      ? `Search ${singular} by name, brand or #ID...`
      : `Search ${singular} by name or #ID...`;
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
  const rememberedFlags = useRef(new Map<string, boolean>());
  const guitarFlags = useMemo(
    () => new Map(guitars.map((g) => [String(g.guitarId), g.isPrimary])),
    [guitars],
  );
  function dateError(
    collection: 'guitars' | 'brands' | 'luthiers',
    item: { id: number | null },
    field: 'startDate' | 'endDate',
  ) {
    const index = getValues(collection).findIndex(
      (link) =>
        ('guitarId' in link
          ? link.guitarId
          : 'brandId' in link
            ? link.brandId
            : link.luthierId) === item.id,
    );
    return errors[collection]?.[index]?.[field]?.message;
  }
  return (
    <>
      <RelationshipList
        label={guitaristFieldLabels.guitars}
        hint={entityFieldHints.guitarist.guitars}
        singular="guitar"
        initial={initial?.guitars ?? []}
        queryOptions={getGuitarsQueryOptions}
        dateError={(item, field) => dateError('guitars', item, field)}
        error={errors.guitars?.message ?? errors.guitars?.root?.message}
        onChange={(items) => {
          const current = new Map(
            getValues('guitars').map((g) => [String(g.guitarId), g.isPrimary]),
          );
          for (const [id, primary] of current)
            rememberedFlags.current.set(id, primary);
          const ids = new Set(items.map((item) => String(item.id)));
          const restored = items.find(
            (item) =>
              !current.has(String(item.id)) &&
              rememberedFlags.current.get(String(item.id)),
          );
          const primary =
            [...current].find(([id, primary]) => primary && ids.has(id))?.[0] ??
            (restored && String(restored.id));
          setValue(
            'guitars',
            items.map((item) => ({
              guitarId: item.id,
              isPrimary: String(item.id) === primary,
              startDate: item.startDate,
              endDate: item.endDate,
            })),
            { shouldDirty: true },
          );
        }}
        extra={(item) => (
          <label>
            <input
              type="checkbox"
              aria-label={`Primary guitar: ${lookupLabel(item)}`}
              checked={guitarFlags.get(String(item.id)) ?? false}
              onChange={(event) => {
                setValue(
                  'guitars',
                  guitars.map((g) => ({
                    ...g,
                    isPrimary: g.guitarId === item.id && event.target.checked,
                  })),
                  { shouldDirty: true },
                );
              }}
            />{' '}
            Primary
          </label>
        )}
      />
      <RelationshipList
        label={guitaristFieldLabels.brands}
        hint={entityFieldHints.guitarist.brands}
        singular="brand"
        initial={initial?.brands ?? []}
        queryOptions={getBrandsQueryOptions}
        dateError={(item, field) => dateError('brands', item, field)}
        error={errors.brands?.message ?? errors.brands?.root?.message}
        onChange={(items) =>
          setValue(
            'brands',
            items.map((item) => ({
              brandId: item.id,
              startDate: item.startDate,
              endDate: item.endDate,
            })),
            { shouldDirty: true },
          )
        }
      />
      <RelationshipList
        label={guitaristFieldLabels.luthiers}
        hint={entityFieldHints.guitarist.luthiers}
        singular="luthier"
        initial={initial?.luthiers ?? []}
        queryOptions={getLuthiersQueryOptions}
        dateError={(item, field) => dateError('luthiers', item, field)}
        error={errors.luthiers?.message ?? errors.luthiers?.root?.message}
        onChange={(items) =>
          setValue(
            'luthiers',
            items.map((item) => ({
              luthierId: item.id,
              startDate: item.startDate,
              endDate: item.endDate,
            })),
            { shouldDirty: true },
          )
        }
      />
    </>
  );
}
