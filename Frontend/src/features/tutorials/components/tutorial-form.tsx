import { useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import {
  EntityForm,
  type PublicationStatus,
} from '@/components/entities/entity-form';
import { QueryFeedback } from '@/components/entities/query-feedback';
import { MarkdownEditor } from '@/components/markdown/markdown-editor';
import { tutorialGlossary } from '@/components/markdown/glossary-markdown';
import { ApiError } from '@/utils/errors';
import {
  maxTutorialBodyLength,
  tutorialNotation,
  inspectTutorialNotation,
  invalidNotationMessage,
} from '@/components/markdown/notation-markdown';
import { TextInput } from '@/components/ui/form/text-input';
import { TextArea } from '@/components/ui/form/text-area';
import { draftOptions } from '@/lib/drafts';

import {
  tutorialTagsQueryOptions,
  selectableTutorialTags,
} from '../api/get-tags';
import { useSaveTutorial } from '../api/save-tutorial';
import {
  tutorialInputSchema,
  tutorialRevisionInput,
  type TutorialInput,
  type TutorialFormProps,
} from '../types/tutorial';

import styles from './tutorial-form.module.css';
import { TutorialPrerequisites } from './tutorial-prerequisites';

function TutorialFields({
  onImportingChange,
  onPublicationStatusChange,
  disabled,
  tutorialId,
  error,
}: {
  onImportingChange: (importing: boolean) => void;
  onPublicationStatusChange: (status: PublicationStatus) => void;
  disabled: boolean;
  tutorialId: number | null;
  error: Error | null;
}) {
  const {
    register,
    control,
    setError,
    formState: { errors },
  } = useFormContext<TutorialInput>();
  const body = useWatch<TutorialInput, 'body'>({ control, name: 'body' });
  const notation = useMemo(() => tutorialNotation(body), [body]);
  const glossaryError = useMemo(() => tutorialGlossary(body).error, [body]);
  useEffect(() => {
    if (!(error instanceof ApiError) || error.status !== 400) return;
    if (
      error.message.startsWith('Glossary term ') ||
      error.message === 'Use one glossary block per tutorial.' ||
      error.message ===
        'Each glossary line must contain a term and definition separated by |.'
    )
      setError('body', { type: 'server', message: error.message });
    if (
      [
        'Prerequisite IDs must be positive and unique.',
        'A tutorial cannot require itself.',
        'One or more prerequisite tutorials do not exist.',
      ].includes(error.message)
    )
      setError('prerequisites', { type: 'server', message: error.message });
  }, [error, setError]);
  const [validated, setValidated] = useState<{
    body: string;
    result: Awaited<ReturnType<typeof inspectTutorialNotation>>;
  } | null>(null);
  const notationError =
    notation.error ??
    (validated?.body === body ? validated.result.error : null);
  const publicationStatus =
    glossaryError || notationError
      ? 'invalid'
      : notation.sources.length > 0 && validated?.body !== body
        ? 'checking'
        : 'valid';
  useLayoutEffect(
    () => onPublicationStatusChange(publicationStatus),
    [onPublicationStatusChange, publicationStatus],
  );
  useEffect(() => {
    if (
      (notation.error && notation.error !== 'Invalid tab') ||
      !notation.sources.length
    )
      return;
    let active = true;
    const timer = setTimeout(() => {
      void inspectTutorialNotation(notation).then((result) => {
        if (active) setValidated({ body, result });
      });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [body, notation]);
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
      <TutorialPrerequisites tutorialId={tutorialId} />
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
            error={
              glossaryError ??
              (notationError === 'Invalid tab'
                ? invalidNotationMessage
                : (notationError ?? errors.body?.message))
            }
            diagnostics={
              validated?.body === body ? validated.result.diagnostics : []
            }
            maxLength={maxTutorialBodyLength}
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
  const [isImporting, setImporting] = useState(false);
  const [publicationStatus, setPublicationStatus] =
    useState<PublicationStatus>('valid');
  const mutation = useSaveTutorial(
    mode,
    id,
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined,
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
    tutorialRevisionInput,
  );
  const navigate = useNavigate();
  return (
    <EntityForm<TutorialInput>
      label="Tutorial"
      mode={mode}
      revisionVersion={loaded && 'version' in loaded ? loaded.version : null}
      id={id}
      revertVersion={revertVersion}
      schema={tutorialInputSchema}
      draft={draft}
      defaultValues={{
        name: loaded?.name ?? '',
        body: loaded?.body ?? '',
        tagIds: loaded?.tags.map((tag) => tag.id) ?? [],
        prerequisites: loaded?.prerequisites ?? [],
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
        JSON.stringify(values.prerequisites.map(({ id }) => id).sort()) ===
          JSON.stringify(loaded.prerequisites.map(({ id }) => id).sort()) &&
        (!('comment' in loaded) || values.comment === loaded.comment)
      }
      pending={mutation.isPending || isImporting}
      publicationStatus={publicationStatus}
      validationSummary="Form has errors"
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
        error={mutation.error}
        tutorialId={draft?.entityId ?? null}
        disabled={mutation.isPending}
        onImportingChange={setImporting}
        onPublicationStatusChange={setPublicationStatus}
      />
    </EntityForm>
  );
}
