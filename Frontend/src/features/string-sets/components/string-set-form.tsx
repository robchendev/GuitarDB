import { useState } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { EntityForm } from '@/components/entities/entity-form';
import { RelationshipPicker } from '@/components/entities/relationship-picker';
import { RevisionFields } from '@/components/entities/revision-fields';
import { TextInput } from '@/components/ui/form/text-input';
import { stringSetRevisionPath } from '@/config/paths';
import { draftOptions } from '@/lib/drafts';
import { getBrandsQueryOptions } from '@/lib/entities/get-brands';

import { useSaveStringSet } from '../api/save-string-set';
import {
  stringSetFieldLabels,
  stringSetFormSchema,
  stringSetInput,
  type StringSetFormProps,
  type StringSetValues,
} from '../types/string-set';

function StringSetFields() {
  const { field } = useController<StringSetValues, 'brand'>({ name: 'brand' });
  const {
    register,
    formState: { errors },
  } = useFormContext<StringSetValues>();
  return (
    <>
      <RelationshipPicker
        label={stringSetFieldLabels.brand}
        plural="brands"
        name={field.name}
        onBlur={field.onBlur}
        selectRef={field.ref}
        onChange={field.onChange}
        queryOptions={getBrandsQueryOptions}
        value={field.value}
        fieldError={errors.brand?.message}
      />
      <TextInput
        label={stringSetFieldLabels.wrapMaterial}
        {...register('wrapMaterial')}
        error={errors.wrapMaterial?.message}
      />
      <TextInput
        label={stringSetFieldLabels.gauge}
        {...register('gauge')}
        error={errors.gauge?.message}
      />
    </>
  );
}

export function StringSetForm({
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: StringSetFormProps) {
  const [loaded] = useState(initial);
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveStringSet(mode, id, rowVersion);
  const navigate = useNavigate();

  return (
    <EntityForm<StringSetValues>
      label="String set"
      mode={mode}
      revisionVersion={loaded && 'version' in loaded ? loaded.version : null}
      id={id}
      schema={stringSetFormSchema}
      defaultValues={{
        name: loaded?.name ?? '',
        comment:
          revertVersion !== undefined
            ? `Revert to version ${revertVersion}`
            : mode === 'create'
              ? 'Initial revision'
              : loaded && 'comment' in loaded
                ? loaded.comment
                : '',
        brand: loaded?.brand ?? null,
        wrapMaterial: loaded?.wrapMaterial ?? '',
        gauge: loaded?.gauge ?? '',
        description: loaded?.description ?? '',
      }}
      unchanged={(values) =>
        loaded !== null &&
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded.name &&
        values.brand?.id === loaded.brand?.id &&
        values.wrapMaterial === loaded.wrapMaterial &&
        values.gauge === loaded.gauge &&
        values.description === (loaded.description ?? '')
      }
      pending={mutation.isPending}
      error={mutation.error}
      reload={reload}
      reloading={reloading}
      onSubmit={(input, markSubmitted) => {
        mutation.mutate(input, {
          onSuccess: (snapshot) => {
            markSubmitted();
            toast.success('Revision committed.');
            void navigate(stringSetRevisionPath(snapshot));
          },
        });
      }}
      revertVersion={revertVersion}
      draft={draftOptions(
        'string-sets',
        mode,
        loaded,
        loaded && 'stringSetId' in loaded
          ? loaded.stringSetId
          : mode === 'edit'
            ? id
            : null,
        stringSetInput,
      )}
    >
      <RevisionFields
        labels={stringSetFieldLabels}
        hints={{
          name: 'Enter the string set model or product code.',
          comment: 'Summarize your changes and include sources if available.',
          description: 'Describe the string set.',
        }}
      >
        <StringSetFields />
      </RevisionFields>
    </EntityForm>
  );
}
