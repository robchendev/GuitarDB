import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import { TextInput } from '@/components/ui/form/text-input';
import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { tutorialTagsQueryOptions, tagTreeOptions } from '../api/get-tags';
import { tutorialTagSchema, type TutorialTag } from '../types/tutorial';

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  parentId: z.string(),
});
type Values = z.infer<typeof schema>;

export function TutorialTagManager() {
  const tags = useQuery(tutorialTagsQueryOptions());
  const cache = useQueryClient();
  const [selected, setSelected] = useState<TutorialTag | null>(null);
  const [deleting, setDeleting] = useState<TutorialTag | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', parentId: '' },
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
            }),
          },
        );
      }
      assertCurrentSession(token);
    },
    onSuccess: async () => {
      setSelected(null);
      setDeleting(null);
      form.reset({ name: '', parentId: '' });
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
    <section>
      <h1>Tutorial tags</h1>
      <QueryFeedback query={tags} loading="Loading tags…" />
      <ul>
        {options.map((tag) => (
          <li key={tag.id}>
            {tag.name}{' '}
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => {
                const original = allTags.find((entry) => entry.id === tag.id);
                if (!original) return;
                mutation.reset();
                setSelected(original);
                setDeleting(null);
                form.reset({
                  name: original.name,
                  parentId:
                    original.parentId === null ? '' : String(original.parentId),
                });
              }}
            >
              Edit
            </button>{' '}
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => {
                mutation.reset();
                setDeleting(tag);
              }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      {deleting && (
        <div role="group" aria-label={`Delete ${deleting.name}`}>
          <strong>Delete {deleting.name}?</strong>{' '}
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ kind: 'delete', id: deleting.id })}
          >
            Delete
          </button>{' '}
          <button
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
          <label>
            Parent tag
            <select {...form.register('parentId')}>
              <option value="">None</option>
              {options
                .filter(
                  (tag) => !selected || !isDescendant(tag.id, selected.id),
                )
                .map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
            </select>
          </label>
          <button type="submit">
            {selected ? 'Save changes' : 'Create tag'}
          </button>
          {selected && (
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                mutation.reset();
                form.reset({ name: '', parentId: '' });
              }}
            >
              Cancel
            </button>
          )}
        </fieldset>
      </form>
      {mutation.error && <ErrorPanel error={mutation.error} />}
    </section>
  );
}
