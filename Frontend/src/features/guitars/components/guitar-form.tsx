import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { revisionPath } from '@/config/paths';
import { ApiError } from '@/utils/errors';

import { getLuthiersQueryOptions } from '../api/get-luthiers';
import { useSaveGuitar } from '../api/save-guitar';
import type { FormProps, Values } from '../types/editor';
import { formSchema } from '../types/editor';

import { GuitarFormView } from './guitar-form-view';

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
    ...getLuthiersQueryOptions(lookup ?? ''),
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
    <GuitarFormView
      mode={mode}
      title={title}
      register={register}
      errors={errors}
      lengths={{
        description: values.description?.length ?? 0,
        comment: values.comment?.length ?? 0,
      }}
      onSubmit={(event) => {
        void submit(event);
      }}
      searchButtonRef={searchLuthierButton}
      lookup={{
        selected: selectedLuthier,
        onSearch: () => {
          void trigger('luthierSearch').then((valid) => {
            if (valid) setLookup(getValues('luthierSearch'));
          });
        },
        visible: lookup !== null,
        pending: luthiers.isFetching,
        error: luthiers.isError ? luthiers.error : null,
        results: luthiers.data,
        onAssign: (luthier) => {
          setSelectedLuthier(luthier);
          setValue('luthierId', luthier.id, { shouldDirty: true });
          setValue('luthierSearch', luthier.name);
          setLookup(null);
          searchLuthierButton.current?.focus();
        },
      }}
      submission={{
        pending: mutation.isPending,
        disabled: mutation.isPending || conflict || unchanged,
        error: mutation.isError ? mutation.error : null,
        conflict,
        reloading,
        onReload: reload,
      }}
    />
  );
}
