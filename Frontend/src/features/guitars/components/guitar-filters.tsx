import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MdClose, MdExpandMore } from 'react-icons/md';

import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import actions from '@/components/ui/actions.module.css';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import { usePagination } from '@/hooks/use-pagination';
import { getLookupOptionsQueryOptions } from '@/lib/catalog/get-lookup-options';

import {
  guitarFilterDefinitions,
  readGuitarFilters,
  type GuitarFilterDefinition,
} from '../guitar-filters';

import styles from './guitar-filters.module.css';

function LookupFilter({
  definition: { label, entity },
  value,
  onChange,
}: {
  definition: GuitarFilterDefinition;
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  const panelId = useId();
  const group = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setQuery(null);
    if (restoreFocus) trigger.current?.focus();
  }, []);
  useEffect(() => {
    if (!open) return;
    const dismissOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !group.current?.contains(event.target)
      )
        close();
    };
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [close, open]);

  const options = useQuery({
    ...getLookupOptionsQueryOptions(entity, query ?? '', true),
    enabled: open && query !== null,
  });
  const applied = useQuery({
    ...getLookupOptionsQueryOptions(entity, `#${value}`, true),
    enabled: value !== null,
  });
  const name = applied.data?.find((option) => option.id === value)?.name;
  const error =
    applied.error?.message ??
    (value !== null && applied.isSuccess && name === undefined
      ? `${label} #${value} was not found.`
      : null);

  return (
    <div
      ref={group}
      className={styles.filter}
      role="group"
      aria-label={`${label} filter`}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          close();
      }}
      onKeyDownCapture={(event) => {
        if (open && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close(true);
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={`${actions.secondary} ${styles.trigger}`}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        <span>
          {value === null ? label : `${label}: ${name ?? `#${value}`}`}
        </span>
        <MdExpandMore aria-hidden="true" />
      </button>
      {value !== null && (
        <button
          className={`${actions.secondary} ${styles.clear}`}
          type="button"
          aria-label={`Clear ${label.toLowerCase()} filter`}
          onClick={() => {
            close(true);
            onChange(null);
          }}
        >
          <MdClose aria-hidden="true" />
        </button>
      )}
      {error && (
        <span className={styles.error} role="status">
          {error}
        </span>
      )}
      {open && (
        <div
          id={panelId}
          className={styles.panel}
          style={{ zIndex: Z_INDEX_RECORD.feedback }}
        >
          <EntityLookup<LookupOption>
            label={label}
            plural={entity}
            selected={null}
            onSelect={(option) => {
              if (option) {
                close(true);
                onChange(option.id);
              }
            }}
            query={query}
            onSearch={setQuery}
            results={options.data?.flatMap(({ id, name }) =>
              id === null ? [] : [{ id, name }],
            )}
            pending={options.isFetching}
            error={options.error}
            focusOnMount
            inlineMenu
          />
        </div>
      )}
    </div>
  );
}

export function GuitarFilters() {
  const { search, update } = usePagination();
  const filters = readGuitarFilters(search);
  return (
    <div className={styles.filters} role="group" aria-label="Guitar filters">
      <select
        className={`${actions.secondary} ${styles.match}`}
        aria-label="Match selected filters"
        value={filters.match ?? 'all'}
        onChange={(event) =>
          update(
            { match: event.currentTarget.value === 'any' ? 'any' : '' },
            true,
          )
        }
      >
        <option value="all">Match all</option>
        <option value="any">Match any</option>
      </select>
      <div className={styles.lookups}>
        {guitarFilterDefinitions.map((definition) => (
          <LookupFilter
            key={definition.key}
            definition={definition}
            value={filters[definition.key] ?? null}
            onChange={(id) =>
              update({ [definition.key]: id === null ? '' : String(id) }, true)
            }
          />
        ))}
      </div>
    </div>
  );
}
