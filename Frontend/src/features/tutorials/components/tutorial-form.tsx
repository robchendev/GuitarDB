import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { EntityForm } from '@/components/entities/entity-form';
import { QueryFeedback } from '@/components/entities/query-feedback';
import { MarkdownEditor } from '@/components/markdown/markdown-editor';
import type { LocalNotation } from '@/components/markdown/notation-local';
import { maxTutorialBodyLength } from '@/components/markdown/notation-references';
import { TextInput } from '@/components/ui/form/text-input';
import { TextArea } from '@/components/ui/form/text-area';
import { draftOptions } from '@/lib/drafts';
import type { UploadProgress } from '@/lib/api-client';

import {
  tutorialTagsQueryOptions,
  selectableTutorialTags,
} from '../api/get-tags';
import { useSaveTutorial } from '../api/save-tutorial';
import { tutorialSaveOptions } from '../api/tutorial-save-options';
import {
  tutorialInputSchema,
  type TutorialInput,
  type TutorialFormProps,
} from '../types/tutorial';

import styles from './tutorial-form.module.css';

function TutorialFields({
  onImportsChange,
  onImportingChange,
  disabled,
}: {
  onImportsChange: (imports: ReadonlyMap<string, LocalNotation>) => void;
  onImportingChange: (importing: boolean) => void;
  disabled: boolean;
}) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<TutorialInput>();
  const tags = useQuery(tutorialTagsQueryOptions());
  const groups = new Map<
    string | undefined,
    ReturnType<typeof selectableTutorialTags>
  >();
  for (const tag of selectableTutorialTags(tags.data ?? [])) {
    const entries = groups.get(tag.group) ?? [];
    entries.push(tag);
    groups.set(tag.group, entries);
  }
  return (
    <>
      <TextInput
        label="Title"
        maxLength={200}
        required
        {...register('name')}
        error={errors.name?.message}
      />
      <Controller
        control={control}
        name="body"
        render={({ field }) => (
          <MarkdownEditor
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            name={field.name}
            inputRef={field.ref}
            error={errors.body?.message}
            maxLength={maxTutorialBodyLength}
            onImportsChange={onImportsChange}
            onImportingChange={onImportingChange}
            disabled={disabled}
          />
        )}
      />
      <fieldset>
        <legend>Tags</legend>
        <QueryFeedback query={tags} />
        <Controller
          control={control}
          name="tagIds"
          render={({ field }) => (
            <div className={styles.tagGroups}>
              {[...groups].map(([group, entries]) => (
                <div
                  key={group ?? 'ungrouped'}
                  className={styles.tagGroup}
                  role="group"
                  aria-label={group}
                >
                  {group && <h3>{group}</h3>}
                  <div className={styles.choices}>
                    {entries.map((tag) => (
                      <label key={tag.id}>
                        <input
                          type="checkbox"
                          checked={field.value.includes(tag.id)}
                          onChange={(event) =>
                            field.onChange(
                              event.currentTarget.checked
                                ? [...field.value, tag.id]
                                : field.value.filter((id) => id !== tag.id),
                            )
                          }
                        />
                        {tag.name}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        />
      </fieldset>
      <TextArea
        label="Edit summary"
        rows={3}
        maxLength={300}
        required
        {...register('comment')}
        error={errors.comment?.message}
      />
    </>
  );
}

export function TutorialForm({
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: TutorialFormProps) {
  const [loaded] = useState(initial);
  const imports = useRef<ReadonlyMap<string, LocalNotation>>(new Map());
  const importing = useRef(false);
  const [isImporting, setImporting] = useState(false);
  const active = useRef<AbortController | null>(null);
  const transferred = useRef<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  function requestOptions(input: object) {
    if (importing.current)
      throw new Error('Wait for the notation import to finish.');
    if (active.current)
      throw new Error('A tutorial save is already in progress.');
    const controller = new AbortController();
    const prepared = tutorialSaveOptions(
      input,
      imports.current,
      setProgress,
      controller.signal,
    );
    transferred.current = prepared.ids;
    active.current = controller;
    setProgress(null);
    setSaving(true);
    return prepared.options;
  }
  function onSaved() {
    for (const id of transferred.current) {
      const local = imports.current.get(id);
      if (local) local.saved = true;
    }
  }
  function onSettled() {
    active.current = null;
    setSaving(false);
    setProgress(null);
  }

  const mutation = useSaveTutorial(
    mode,
    id,
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined,
    requestOptions,
    onSaved,
    onSettled,
  );
  const draft = draftOptions<TutorialInput>(
    'tutorials',
    mode,
    loaded,
    loaded && 'tutorialId' in loaded
      ? loaded.tutorialId
      : mode === 'edit'
        ? id
        : null,
  );
  const navigate = useNavigate();
  return (
    <EntityForm<TutorialInput>
      label="Tutorial"
      showIds={false}
      mode={mode}
      id={id}
      revertVersion={revertVersion}
      schema={tutorialInputSchema}
      draft={
        draft && { ...draft, requestOptions, onSaved, onSaveSettled: onSettled }
      }
      defaultValues={{
        name: loaded?.name ?? '',
        body: loaded?.body ?? '',
        tagIds: loaded?.tags.map((tag) => tag.id) ?? [],
        comment:
          revertVersion !== undefined
            ? `Revert to version ${revertVersion}`
            : mode === 'create'
              ? 'Initial revision'
              : loaded && 'comment' in loaded
                ? loaded.comment
                : '',
      }}
      unchanged={(values) =>
        loaded !== null &&
        values.name === loaded.name &&
        values.body === loaded.body &&
        JSON.stringify([...values.tagIds].sort()) ===
          JSON.stringify(loaded.tags.map((tag) => tag.id).sort()) &&
        (!('comment' in loaded) || values.comment === loaded.comment)
      }
      pending={mutation.isPending || isImporting || saving}
      error={mutation.error}
      reload={reload}
      reloading={reloading}
      onSubmit={(input, markSubmitted) =>
        mutation.mutate(input, {
          onSuccess: (snapshot) => {
            markSubmitted();
            toast.success('Revision committed.');
            void navigate(
              `/tutorials/${snapshot.tutorialId ?? 'new'}/revisions/${snapshot.id}`,
            );
          },
        })
      }
    >
      <TutorialFields
        disabled={saving}
        onImportsChange={(values) => {
          imports.current = values;
        }}
        onImportingChange={(value) => {
          importing.current = value;
          setImporting(value);
        }}
      />
      {saving && (
        <p role="status">
          {progress && !progress.complete
            ? `${progress.loaded.toLocaleString()} bytes transferred${progress.total === undefined ? '' : ` of ${progress.total.toLocaleString()}`}.`
            : progress?.complete
              ? 'Processing notation and saving...'
              : 'Saving...'}
        </p>
      )}
    </EntityForm>
  );
}
