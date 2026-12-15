import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';

import { EntityForm } from '@/components/entities/entity-form';
import { RevisionFields } from '@/components/entities/revision-fields';
import { materialRevisionPath } from '@/config/paths';
import { revisionFieldLabels } from '@/constants/revision-field-labels';
import { draftOptions } from '@/lib/drafts';
import type { EntityFormProps } from '@/types/entities';
import {
  createRevisionContentSchema,
  type RevisionContentValues,
} from '@/types/revisions';

import { invalidateMaterialReferences } from '../api/query-keys';
import { useSaveMaterial } from '../api/save-material';
import type { Material, MaterialRevision } from '../types/material';

const schema = createRevisionContentSchema(revisionFieldLabels);
const hints = {
  name: 'Enter the material’s common name.',
  description: 'Optional. Describe the material in plain text.',
  comment: 'Explain what changed and why.',
};

export function MaterialForm({
  mode,
  id,
  initial,
  reload,
  reloading,
  revertVersion,
}: EntityFormProps<Material, MaterialRevision>) {
  const [loaded] = useState(initial);
  const rowVersion =
    loaded && 'rowVersion' in loaded ? loaded.rowVersion : undefined;
  const mutation = useSaveMaterial(mode, id, rowVersion);
  const navigate = useNavigate();
  const draft = draftOptions<RevisionContentValues>(
    'materials',
    mode,
    loaded,
    loaded && 'materialId' in loaded
      ? loaded.materialId
      : mode === 'edit'
        ? id
        : null,
  );
  return (
    <EntityForm<RevisionContentValues>
      label="Material"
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
            void navigate(materialRevisionPath(snapshot));
          },
        });
      }}
    >
      <RevisionFields labels={revisionFieldLabels} hints={hints} />
    </EntityForm>
  );
}
