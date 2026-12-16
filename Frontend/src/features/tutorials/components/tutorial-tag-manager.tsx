import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import actions from '@/components/ui/actions.module.css';
import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { tutorialTagsQueryOptions, tagTreeOptions } from '../api/get-tags';
import { tutorialTagSchema, type TutorialTag } from '../types/tutorial';

import styles from './tutorial-tag-manager.module.css';

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  parentId: z.string(),
  isGroupOnly: z.boolean(),
});
type Values = z.infer<typeof schema>;

export function TutorialTagManager() {
  const tags = useQuery(tutorialTagsQueryOptions());
  const cache = useQueryClient();
  const [selected, setSelected] = useState<TutorialTag | null>(null);
  const [deleting, setDeleting] = useState<TutorialTag | null>(null);
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected || deleting) {
      editor.current
        ?.querySelector<HTMLInputElement | HTMLButtonElement>('input, button')
        ?.focus();
    }
  }, [selected, deleting]);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', parentId: '', isGroupOnly: false },
  });
  const mutation = useMutation({
    mutationFn: async (
      change: { kind: 'save'; input: Values } | { kind: 'delete'; id: number },
    ) => {
      const token = getSession().user?.token;
      if (change.kind === 'delete') {
        await request(`tutorialtags/${change.id}`, z.undefined(), {
          method: 'DELETE',
        });
      } else {
        await request(
          `tutorialtags${selected ? `/${selected.id}` : ''}`,
          tutorialTagSchema,
          {
            method: selected ? 'PUT' : 'POST',
            body: JSON.stringify({
              name: change.input.name,
              parentId: change.input.parentId
                ? Number(change.input.parentId)
                : null,
              isGroupOnly: change.input.isGroupOnly,
            }),
          },
        );
      }
      assertCurrentSession(token);
    },
    onSuccess: async () => {
      setSelected(null);
      setDeleting(null);
      form.reset({ name: '', parentId: '', isGroupOnly: false });
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['tutorial-tags'] }),
        cache.invalidateQueries({ queryKey: ['tutorials'] }),
      ]);
    },
  });
  const allTags = tags.data ?? [];
  function isDescendant(id: number, ancestorId: number) {
    const seen = new Set<number>();
    let tag = allTags.find((candidate) => candidate.id === id);
    while (tag) {
      if (tag.id === ancestorId || seen.has(tag.id)) return true;
      seen.add(tag.id);
      tag = allTags.find((candidate) => candidate.id === tag?.parentId);
    }
    return false;
  }
  const options = tagTreeOptions(allTags);
  return (
    <section className={styles.manager}>
      <h1>Tutorial tags</h1>
      <QueryFeedback query={tags} loading="Loading tags…" />
      <div className={styles.workspace}>
        <ul className={styles.tree}>
          {options.map((tag) => (
            <li
              key={tag.id}
              className={tag.isGroupOnly ? styles.groupRow : undefined}
            >
              <span
                className={styles.tagName}
                style={{ paddingInlineStart: `${tag.depth}rem` }}
              >
                {tag.name} {tag.isGroupOnly && <span>(Group)</span>}
              </span>
              <span className={styles.rowActions}>
                <button
                  className={actions.secondary}
                  type="button"
                  disabled={mutation.isPending}
                  onClick={() => {
                    const original = allTags.find(
                      (entry) => entry.id === tag.id,
                    );
                    if (!original) return;
                    mutation.reset();
                    setSelected(original);
                    setDeleting(null);
                    form.reset({
                      name: original.name,
                      parentId:
                        original.parentId === null
                          ? ''
                          : String(original.parentId),
                      isGroupOnly: original.isGroupOnly,
                    });
                  }}
                >
                  Edit
                </button>{' '}
                <button
                  className={actions.secondary}
                  type="button"
                  disabled={mutation.isPending}
                  onClick={() => {
                    mutation.reset();
                    setDeleting(tag);
                  }}
                >
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
        <div ref={editor} className={styles.editor}>
          {deleting && (
            <div
              className={styles.confirmation}
              role="group"
              aria-label={`Delete ${deleting.name}`}
            >
              <strong>Delete {deleting.name}?</strong>{' '}
              <button
                className={actions.secondary}
                type="button"
                disabled={mutation.isPending}
                onClick={() =>
                  mutation.mutate({ kind: 'delete', id: deleting.id })
                }
              >
                Delete
              </button>{' '}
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
          <h2>{selected ? 'Edit tag' : 'Create tag'}</h2>
          <form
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
                maxLength={100}
                {...form.register('name')}
                error={form.formState.errors.name?.message}
              />
              <label className={styles.parent}>
                Parent tag
                <select {...form.register('parentId')}>
                  <option value="">None</option>
                  {options
                    .filter(
                      (tag) =>
                        tag.isGroupOnly &&
                        (!selected || !isDescendant(tag.id, selected.id)),
                    )
                    .map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className={styles.checkbox}>
                <input type="checkbox" {...form.register('isGroupOnly')} />
                Group only
              </label>
              <div className={styles.rowActions}>
                <button className={actions.primary} type="submit">
                  {selected ? 'Save changes' : 'Create tag'}
                </button>
                {selected && (
                  <button
                    className={actions.secondary}
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      mutation.reset();
                      form.reset({
                        name: '',
                        parentId: '',
                        isGroupOnly: false,
                      });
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
