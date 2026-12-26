import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import { TextArea } from '@/components/ui/form/text-area';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import actions from '@/components/ui/actions.module.css';
import { request } from '@/lib/api-client';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import { assertCurrentSession, getSession } from '@/stores/session';

import {
  getGuitarSpecificationValuesQueryOptions,
  definitionLabels,
  definitionValueSchema,
  type DefinitionValue,
  type GuitarSpecificationResource,
} from '../api/get-specification-values';

import styles from './guitar-specification-manager.module.css';

const maximumNameLength = 100;
const maximumDescriptionLength = 2000;
const pageSize = 20;
const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Please enter a name')
    .max(
      maximumNameLength,
      `Name must be at most ${maximumNameLength} characters`,
    ),
  description: z
    .string()
    .max(
      maximumDescriptionLength,
      `Description must be at most ${maximumDescriptionLength} characters`,
    ),
});
type Values = z.infer<typeof schema>;

export function GuitarSpecificationManager({
  resource,
}: {
  resource: GuitarSpecificationResource;
}) {
  const [page, setPage] = useState(1);
  const values = useQuery(
    getGuitarSpecificationValuesQueryOptions(resource, { page, pageSize }),
  );
  const cache = useQueryClient();
  const [selected, setSelected] = useState<DefinitionValue | null>(null);
  const [deleting, setDeleting] = useState<DefinitionValue | null>(null);
  const editor = useRef<HTMLDivElement>(null);
  const { label, heading } = definitionLabels[resource];
  const hasDescription =
    resource === 'materials' || resource === 'material-construction-grades';
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '' },
  });
  useEffect(() => {
    if (selected || deleting)
      editor.current
        ?.querySelector<HTMLInputElement | HTMLButtonElement>('input, button')
        ?.focus();
  }, [selected, deleting]);
  const mutation = useMutation({
    mutationFn: async (
      change: { kind: 'save'; input: Values } | { kind: 'delete'; id: number },
    ) => {
      const token = getSession().user?.token;
      if (change.kind === 'delete')
        await request(`${resource}/${change.id}`, z.undefined(), {
          method: 'DELETE',
        });
      else
        await request(
          `${resource}${selected ? `/${selected.id}` : ''}`,
          definitionValueSchema,
          {
            method: selected ? 'PUT' : 'POST',
            body: JSON.stringify(
              hasDescription ? change.input : { name: change.input.name },
            ),
          },
        );
      assertCurrentSession(token);
    },
    onSuccess: async () => {
      setSelected(null);
      setDeleting(null);
      form.reset({ name: '', description: '' });
      await Promise.all([
        cache.invalidateQueries({ queryKey: [resource] }),
        cache.invalidateQueries({
          queryKey: getSpecificationOptionsQueryOptions().queryKey,
        }),
        cache.invalidateQueries({ queryKey: ['guitars'] }),
      ]);
    },
  });
  return (
    <section className={styles.manager}>
      <h1>{heading}</h1>
      <QueryFeedback
        query={values}
        loading={`Loading ${heading.toLowerCase()}...`}
      />
      <div className={styles.workspace}>
        <div>
          <ul className={styles.values}>
            {values.data?.items.map((value) => (
              <li key={value.id}>
                <span>{value.name}</span>
                <span className={styles.rowActions}>
                  <button
                    className={actions.secondary}
                    type="button"
                    disabled={mutation.isPending}
                    aria-label={`Edit ${value.name}`}
                    onClick={() => {
                      mutation.reset();
                      setSelected(value);
                      setDeleting(null);
                      form.reset({
                        name: value.name,
                        description: value.description ?? '',
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className={actions.secondary}
                    type="button"
                    disabled={mutation.isPending}
                    aria-label={`Delete ${value.name}`}
                    onClick={() => {
                      mutation.reset();
                      setDeleting(value);
                    }}
                  >
                    Delete
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {values.data?.pagination && (
            <PaginationControls
              page={page}
              pageSize={pageSize}
              pagination={values.data.pagination}
              loading={values.isFetching}
              onPage={setPage}
            />
          )}
        </div>
        <div ref={editor} className={styles.editor}>
          {deleting && (
            <div
              role="group"
              aria-label={`Delete ${deleting.name}`}
              className={styles.rowActions}
            >
              <strong>Delete {deleting.name}?</strong>
              <button
                className={actions.secondary}
                type="button"
                disabled={mutation.isPending}
                onClick={() =>
                  mutation.mutate({ kind: 'delete', id: deleting.id })
                }
              >
                Delete
              </button>
              <button
                className={actions.secondary}
                type="button"
                disabled={mutation.isPending}
                onClick={() => setDeleting(null)}
              >
                Cancel
              </button>
            </div>
          )}
          <h2>{selected ? `Edit ${label}` : `Create ${label}`}</h2>
          <form
            noValidate
            onSubmit={(event) =>
              void form.handleSubmit((input) =>
                mutation.mutate({ kind: 'save', input }),
              )(event)
            }
          >
            <fieldset disabled={mutation.isPending}>
              <TextInput
                label="Name"
                required
                maxLength={maximumNameLength}
                {...form.register('name')}
                error={form.formState.errors.name?.message}
              />
              {hasDescription && (
                <TextArea
                  label="Description"
                  rows={8}
                  {...form.register('description')}
                  error={form.formState.errors.description?.message}
                />
              )}
              <div className={styles.rowActions}>
                <button className={actions.primary} type="submit">
                  {selected ? 'Save changes' : `Create ${label}`}
                </button>
                {selected && (
                  <button
                    className={actions.secondary}
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      mutation.reset();
                      form.reset({ name: '', description: '' });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </fieldset>
          </form>
          {mutation.error && <ErrorPanel error={mutation.error} />}
        </div>
      </div>
    </section>
  );
}
