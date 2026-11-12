import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { ErrorPanel } from '../../components/ErrorPanel';
import { TextArea } from '../../components/TextArea';
import { TextInput } from '../../components/TextInput';
import { ApiError } from '../../lib/errors';
import type { Guitar } from '../catalog/models';
import type { GuitarRevision } from './models';
import { revisionPath } from './models';
import { luthierSearchOptions, useSaveGuitar } from './queries';

const formSchema = z.object({
  name: z
    .string()
    .min(1, 'Please enter a name')
    .max(100, 'Name must be at most 100 characters')
    .refine((value) => value.trim().length > 0, 'Please enter a name'),
  description: z
    .string()
    .max(2000, 'Description must be at most 2000 characters'),
  comment: z
    .string()
    .min(1, 'Please enter a comment')
    .max(300, 'Comment must be at most 300 characters')
    .refine((value) => value.trim().length > 0, 'Please enter a comment'),
  luthierId: z.number().int().positive().nullable(),
  luthierSearch: z
    .string()
    .max(100, 'Luthier name must be at most 100 characters'),
  countryId: z.string().nullable(),
});

type Values = z.infer<typeof formSchema>;

export type Mode = 'create' | 'edit' | 'revision';

type FormProps = {
  mode: Mode;
  id: number | null;
  initial: Guitar | GuitarRevision | null;
  reload: () => void;
  reloading: boolean;
};

export function GuitarForm({
  mode,
  id,
  initial,
  reload,
  reloading,
}: FormProps) {
  const [loaded] = useState(initial);
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveGuitar(mode, id, rowVersion);
  const navigate = useNavigate();
  const searchLuthierButton = useRef<HTMLButtonElement>(null);
  const [lookup, setLookup] = useState<string | null>(null);
  const [selectedLuthier, setSelectedLuthier] = useState(
    loaded?.luthier ?? null,
  );
  const luthiers = useQuery({
    ...luthierSearchOptions(lookup ?? ''),
    enabled: lookup !== null,
  });
  const {
    register,
    handleSubmit,
    control,
    trigger,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: loaded?.name ?? '',
      description: loaded?.description ?? '',
      comment:
        mode === 'create'
          ? 'Initial revision'
          : loaded && 'comment' in loaded
            ? loaded.comment
            : '',
      luthierId: loaded?.luthier?.id ?? null,
      luthierSearch: loaded?.luthier?.name ?? '',
      countryId: loaded?.country?.id ?? null,
    },
  });
  const values = useWatch({ control });
  const unchanged =
    Boolean(loaded) &&
    values.name === loaded?.name &&
    values.description === (loaded?.description ?? '') &&
    values.luthierId === (loaded?.luthier?.id ?? null);
  const conflict =
    mutation.error instanceof ApiError && mutation.error.status === 409;
  const title =
    mode === 'create'
      ? 'Create guitar'
      : mode === 'edit'
        ? `Edit Guitar (ID: ${id})`
        : `Edit Guitar Revision (Revision ID: ${id})`;
  const submit = handleSubmit((input) => {
    mutation.mutate(
      {
        name: input.name,
        description: input.description,
        comment: input.comment,
        luthierId: input.luthierId,
        countryId: input.countryId,
      },
      {
        onSuccess: (snapshot) => {
          toast.success(
            mode === 'revision'
              ? `Guitar revision ID ${snapshot.id} successfully updated! It will be reviewed shortly.`
              : `Guitar revision ID ${snapshot.id} successfully created! It will be reviewed by the moderation team shortly for Guitar ${mode === 'create' ? 'Creation' : 'Update'}.`,
          );
          void navigate(revisionPath(snapshot));
        },
      },
    );
  });
  return (
    <form
      className="editor-form"
      noValidate
      aria-busy={mutation.isPending}
      onSubmit={(event) => {
        void submit(event);
      }}
    >
      <div>
        <h1>GuitarDB</h1>
        <h2>{title}</h2>
        {mode !== 'create' && (
          <p>
            {mode === 'revision'
              ? "You can modify your guitar revision while it hasn't been committed, a moderator will review your changes and approve or reject it before the change is fully committed."
              : 'Upon submitting this edit, a moderator will review your changes and approve or reject it before the change is fully committed.'}
          </p>
        )}
      </div>
      <TextInput
        label="Name"
        required
        {...register('name')}
        error={errors.name?.message}
      />
      <TextArea
        label="Description"
        rows={8}
        {...register('description')}
        error={errors.description?.message}
      />
      {mode !== 'create' && (
        <>
          <TextInput
            label="Luthier (TODO Search)"
            {...register('luthierSearch')}
            error={errors.luthierSearch?.message}
          />
          <div>Selected luthier: {selectedLuthier?.name ?? 'None'}</div>
          <button
            ref={searchLuthierButton}
            type="button"
            onClick={() => {
              void trigger('luthierSearch').then((valid) => {
                if (valid) setLookup(getValues('luthierSearch'));
              });
            }}
          >
            Search Luthier
          </button>
          {lookup !== null && (
            <>
              {luthiers.isFetching && (
                <p role="status">Searching luthiers...</p>
              )}
              {luthiers.isError && <ErrorPanel error={luthiers.error} />}
              {luthiers.data && !luthiers.data.length && (
                <p>No luthiers found.</p>
              )}
              {luthiers.data?.map((luthier) => (
                <div key={luthier.id}>
                  {luthier.name}{' '}
                  <button
                    type="button"
                    aria-label={`Assign ${luthier.name}`}
                    onClick={() => {
                      setSelectedLuthier(luthier);
                      setValue('luthierId', luthier.id, {
                        shouldDirty: true,
                      });
                      setValue('luthierSearch', luthier.name);
                      setLookup(null);
                      searchLuthierButton.current?.focus();
                    }}
                  >
                    Assign
                  </button>
                </div>
              ))}
            </>
          )}
        </>
      )}
      {mode === 'edit' && (
        <div>Can't find your luthier? Add them (link to New Luthier page)</div>
      )}
      <p>Description Length: {values.description?.length ?? 0}/2000</p>
      <TextArea
        label="Comment (briefly describe why this change is needed)"
        rows={4}
        required
        {...register('comment')}
        error={errors.comment?.message}
      />
      <p>Comment Length: {values.comment?.length ?? 0}/300</p>
      <div>{mutation.isError && <ErrorPanel error={mutation.error} />}</div>
      {conflict && (
        <div role="alert">
          <p>
            This revision changed since you loaded it. Reload before editing
            again; this discards your unsaved changes.
          </p>
          <button type="button" disabled={reloading} onClick={reload}>
            Reload current revision
          </button>
        </div>
      )}
      <div className="bottom-row">
        <button
          className="primary"
          type="submit"
          disabled={mutation.isPending || conflict || unchanged}
        >
          {mode === 'create'
            ? 'Create guitar'
            : mode === 'edit'
              ? 'Edit guitar'
              : 'Edit guitar revision'}
        </button>
      </div>
    </form>
  );
}
