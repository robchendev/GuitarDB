import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';
import { revisionFieldLabels } from '@/constants/revision-field-labels';
import { draftOptions } from '@/lib/drafts';
import type { EntityFormProps } from '@/types/entities';
import {
  createRevisionContentSchema,
  type RevisionContentValues,
} from '@/types/revisions';

import { invalidateMaterialReferences } from '../api/query-keys';
import { useSaveMaterial } from '../api/save-material';
import type {
  Material,
  MaterialResource,
  MaterialRevision,
} from '../types/material';

import { materialDefinitions } from './material-definition';

const schema = createRevisionContentSchema(revisionFieldLabels);
const hints = {
  name: 'Enter the common name.',
  description: 'Optional. Use plain text.',
  comment: 'Explain what changed and why.',
};

type FormProps = EntityFormProps<Material, MaterialRevision>;

export function MaterialFormForMaterial(props: FormProps) {
  return <MaterialForm {...props} resource="materials" />;
}

export function MaterialFormForConstructionGrade(props: FormProps) {
  return <MaterialForm {...props} resource="material-construction-grades" />;
}

function MaterialForm({
  resource,
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: FormProps & { resource: MaterialResource }) {
  const [loaded] = useState(initial);
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveMaterial(resource, mode, id, rowVersion);
  const navigate = useNavigate();
  const draft = draftOptions<RevisionContentValues>(
    resource,
    mode,
    loaded,
    loaded && 'entryId' in loaded
      ? loaded.entryId
      : mode === 'edit'
        ? id
        : null,
  );
  return (
    <EntityForm<RevisionContentValues>
      label={materialDefinitions[resource].label}
      mode={mode}
      revertVersion={revertVersion}
      id={id}
      schema={schema}
      draft={draft && { ...draft, onPublish: invalidateMaterialReferences }}
      defaultValues={{
        name: loaded?.name ?? '',
        description: loaded?.description ?? '',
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
        (!('comment' in loaded) || values.comment === loaded.comment) &&
        values.name === loaded.name &&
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
            void navigate(
              `/${resource}/${snapshot.entryId ?? 'new'}/revisions/${snapshot.id}`,
            );
          },
        });
      }}
    >
      <RevisionFields labels={revisionFieldLabels} hints={hints} />
    </EntityForm>
  );
}
