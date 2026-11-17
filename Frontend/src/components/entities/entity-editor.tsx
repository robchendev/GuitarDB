import { useQuery } from '@tanstack/react-query';
import { useState, type ComponentType } from 'react';
import { useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { useAuth } from '@/lib/auth';
import type {
  EditorMode,
  EntityContentDefinition,
  EntityDiff,
  EntityFormProps,
  EntityRecord,
  EntityRevision,
} from '@/types/entities';
import { routeId } from '@/utils/pagination';

import { EntityFrame } from './entity-frame';
import { QueryFeedback } from './query-feedback';

export function EntityEditor<
  T extends EntityRecord,
  R extends EntityRevision,
  D extends EntityDiff,
>({
  entity,
  mode,
  form: Form,
}: {
  entity: EntityContentDefinition<T, R, D>;
  mode: EditorMode;
  form: ComponentType<EntityFormProps<T, R>>;
}) {
  const params = useParams();
  const id = routeId(mode === 'revision' ? params.revisionId : params.id);
  const entityId = routeId(params.id);
  const { user } = useAuth();
  const [generation, setGeneration] = useState(0);
  const record = useQuery({
    ...entity.get(id ?? 0),
    enabled: mode === 'edit' && id !== null,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const revision = useQuery({
    ...entity.revision(id),
    enabled: mode === 'revision' && id !== null,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const query = mode === 'revision' ? revision : record;
  if (mode !== 'create' && id === null)
    return (
      <ErrorPanel
        error={
          new Error(`Invalid ${entity.label.toLowerCase()} or revision ID.`)
        }
      />
    );
  if (mode !== 'create' && query.isPending)
    return <p role="status">Loading editor...</p>;
  if (mode !== 'create' && query.isError)
    return <QueryFeedback query={query} />;
  const initial =
    mode === 'revision' ? revision.data : mode === 'edit' ? record.data : null;
  if (mode === 'revision' && revision.data) {
    const snapshot = revision.data;
    if (
      (params.id !== 'new' && entityId !== entity.entityId(snapshot)) ||
      (params.id === 'new' && entity.entityId(snapshot) !== null)
    ) {
      return (
        <ErrorPanel
          error={
            new Error(
              `This revision does not belong to this ${entity.label.toLowerCase()}.`,
            )
          }
        />
      );
    }
    if (
      snapshot.createdById !== user?.id ||
      !['Draft', 'Pending'].includes(snapshot.status)
    ) {
      return (
        <ErrorPanel
          error={
            new Error('Only the author can edit a pending or draft revision.')
          }
        />
      );
    }
  }
  return (
    <>
      {mode !== 'create' && (
        <EntityFrame
          entity={entity}
          id={
            mode === 'revision' && revision.data
              ? entity.entityId(revision.data)
              : id
          }
        />
      )}
      <Form
        key={`${mode}-${id}-${generation}`}
        mode={mode}
        id={id}
        initial={initial ?? null}
        reloading={query.isFetching}
        reload={() => {
          void query.refetch().then((result) => {
            if (result.isSuccess) setGeneration((current) => current + 1);
          });
        }}
      />
    </>
  );
}
