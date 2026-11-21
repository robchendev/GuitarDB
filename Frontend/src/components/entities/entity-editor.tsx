import { useQuery } from '@tanstack/react-query';
import { useState, type ComponentType } from 'react';
import { useParams } from 'react-router';

import { EditorSignInNotice } from '@/components/auth/editor-sign-in-notice';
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
  const { user, signInAgainFor } = useAuth();
  const ownerId = user?.id ?? signInAgainFor;
  const [generation, setGeneration] = useState(0);
  const editorKey = `${mode}-${id}-${ownerId}-${generation}`;
  const record = useQuery({
    ...entity.get(id ?? 0),
    enabled: Boolean(user) && mode === 'edit' && id !== null,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const revision = useQuery({
    ...entity.revision(id),
    enabled: Boolean(user) && mode === 'revision' && id !== null,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const query = mode === 'revision' ? revision : record;
  // Keep the form's original snapshot across session recovery until an explicit reload.
  const [loaded, setLoaded] = useState({
    editorKey,
    record: record.data,
    revision: revision.data,
  });
  const loadedRecord =
    (loaded.editorKey === editorKey ? loaded.record : undefined) ?? record.data;
  const loadedRevision =
    (loaded.editorKey === editorKey ? loaded.revision : undefined) ??
    revision.data;
  if (
    loaded.editorKey !== editorKey ||
    loadedRecord !== loaded.record ||
    loadedRevision !== loaded.revision
  )
    setLoaded({ editorKey, record: loadedRecord, revision: loadedRevision });
  const initial =
    mode === 'revision'
      ? loadedRevision
      : mode === 'edit'
        ? loadedRecord
        : null;
  if (mode !== 'create' && id === null)
    return (
      <ErrorPanel
        error={
          new Error(`Invalid ${entity.label.toLowerCase()} or revision ID.`)
        }
      />
    );
  if (mode !== 'create' && !initial) {
    if (signInAgainFor !== null)
      return <EditorSignInNotice userId={signInAgainFor} />;
    if (query.isError) return <QueryFeedback query={query} />;
    return <p role="status">Loading editor...</p>;
  }
  if (mode === 'revision' && loadedRevision) {
    const snapshot = loadedRevision;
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
      snapshot.createdById !== ownerId ||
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
            mode === 'revision' && loadedRevision
              ? entity.entityId(loadedRevision)
              : id
          }
        />
      )}
      <Form
        key={editorKey}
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
