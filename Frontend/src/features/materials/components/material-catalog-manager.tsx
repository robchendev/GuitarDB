import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

import editor from '@/components/entities/entity-form.module.css';
import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import { TextInput } from '@/components/ui/form/text-input';
import table from '@/components/ui/table/table.module.css';
import { useAuth } from '@/lib/auth';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import type { CatalogExcerpt } from '@/types/catalog';

import { useSaveMaterialLookup } from '../api/save-material-lookup';
import {
  materialCatalogs,
  materialNameSchema,
  type MaterialCatalogType,
} from '../types/material-catalog';

import styles from './material-catalog-manager.module.css';
import { DeleteMaterialDialog } from './delete-material-dialog';

export function MaterialCatalogManager() {
  const typeId = useId();
  const nameId = useId();
  const [type, setType] = useState<MaterialCatalogType>('materials');
  const [selected, setSelected] = useState<CatalogExcerpt | null>(null);
  const [dangerZone, setDangerZone] = useState(false);
  const [deleting, setDeleting] = useState<CatalogExcerpt | null>(null);
  const { roles } = useAuth();
  const isAdmin = roles.includes('Admin');
  const query = useQuery(getSpecificationOptionsQueryOptions());
  const mutation = useSaveMaterialLookup();
  const busy = mutation.isPending;
  const form = useForm({
    resolver: zodResolver(materialNameSchema),
    defaultValues: { name: '' },
  });
  const choose = (lookup: CatalogExcerpt | null) => {
    setSelected(lookup);
    form.reset({ name: lookup?.name ?? '' });
    mutation.reset();
  };
  const options = query.data?.[type];
  return (
    <div className={editor.form}>
      <header className={editor.heading}>
        <h1>Material catalog management</h1>
        <p>
          Add lookup options or correct their names. Renaming keeps the same ID
          and updates the name on existing guitars and revisions. Do not rename
          an option to give it a different meaning.
        </p>
      </header>
      <div className={field.control}>
        <label htmlFor={typeId}>Catalog</label>
        <select
          id={typeId}
          className={field.input}
          value={type}
          disabled={busy}
          onChange={(event) => {
            const value = event.target.value;
            if (
              value === 'materials' ||
              value === 'materialConstructions' ||
              value === 'materialGrades'
            ) {
              setType(value);
              setDangerZone(false);
              choose(null);
            }
          }}
        >
          {Object.entries(materialCatalogs).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <form
        className={styles.editor}
        noValidate
        aria-busy={mutation.isPending}
        onSubmit={(event) =>
          void form.handleSubmit(({ name }) => {
            mutation.mutate(
              { type, name, ...(selected && { id: selected.id }) },
              {
                onSuccess: (saved) => {
                  choose(null);
                  toast.success(
                    selected
                      ? `Renamed lookup #${saved.id} to ${saved.name}.`
                      : `Added ${saved.name} (#${saved.id}).`,
                  );
                },
              },
            );
          })(event)
        }
      >
        <h2>{selected ? `Rename lookup #${selected.id}` : 'Add lookup'}</h2>
        <TextInput
          id={nameId}
          label="Name"
          maxLength={100}
          disabled={busy}
          {...form.register('name')}
          error={form.formState.errors.name?.message}
        />
        {mutation.error && <ErrorPanel error={mutation.error} />}
        <div className={actions.bottomRow}>
          {selected && (
            <button
              type="button"
              className={actions.secondary}
              disabled={busy}
              onClick={() => choose(null)}
            >
              Cancel rename
            </button>
          )}
          <button
            type="submit"
            className={actions.primary}
            disabled={busy || !query.data}
          >
            {selected ? 'Save name' : 'Add lookup'}
          </button>
        </div>
      </form>
      <section aria-label={materialCatalogs[type]}>
        <div className={styles.heading}>
          <h2>{materialCatalogs[type]}</h2>
          <button
            type="button"
            className={actions.secondary}
            disabled={query.isFetching || busy}
            onClick={() => void query.refetch()}
          >
            Refresh options
          </button>
        </div>
        <QueryFeedback query={query} loading="Loading material options..." />
        {isAdmin && type === 'materials' && (
          <label className={styles.dangerZone}>
            <input
              type="checkbox"
              checked={dangerZone}
              disabled={busy}
              onChange={(event) => setDangerZone(event.target.checked)}
            />{' '}
            Danger Zone: enable material deletion
          </label>
        )}
        {options &&
          (options.length === 0 ? (
            <p>No lookup options yet.</p>
          ) : (
            <table
              className={`${table.base} ${table.directory} ${styles.table}`}
            >
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Name</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {options.map((lookup) => (
                  <tr key={lookup.id}>
                    <td>#{lookup.id}</td>
                    <td>{lookup.name}</td>
                    <td>
                      <div className={styles.controls}>
                        <button
                          type="button"
                          className={actions.secondary}
                          disabled={busy}
                          aria-label={`Rename ${lookup.name} (#${lookup.id})`}
                          onClick={() => {
                            choose(lookup);
                            document.getElementById(nameId)?.focus();
                          }}
                        >
                          Rename
                        </button>
                        {isAdmin && type === 'materials' && dangerZone && (
                          <button
                            type="button"
                            className={actions.secondary}
                            disabled={busy}
                            aria-label={`Delete ${lookup.name} (#${lookup.id})`}
                            onClick={() => setDeleting(lookup)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </section>
      {isAdmin && deleting && (
        <DeleteMaterialDialog
          material={deleting}
          close={() => setDeleting(null)}
          onDeleted={() => {
            if (selected?.id === deleting.id) choose(null);
            setDeleting(null);
            setDangerZone(false);
          }}
        />
      )}
    </div>
  );
}
