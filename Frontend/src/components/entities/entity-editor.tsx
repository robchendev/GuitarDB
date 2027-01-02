import { useQuery } from '@tanstack/react-query';
import { useState, type ComponentType } from 'react';
import { useParams, useSearchParams } from 'react-router';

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
import { canModerate } from '@/utils/roles';

import { QueryFeedback } from './query-feedback';

export function EntityEditor<T extends EntityRecord, R extends EntityRevision>({
  entity,
  mode,
  form: Form,
}: {
  entity: Pick<
    EntityContentDefinition<T, R, EntityDiff>,
    'get' | 'revision' | 'entityId' | 'revisionContent' | 'label'
  >;
  mode: EditorMode;
  form: ComponentType<EntityFormProps<T, R>>;
}) {
  const params = useParams();
  const [search] = useSearchParams();
  const reverting = mode === 'edit' && search.has('revertRevisionId');
  const sourceId = reverting
    ? routeId(search.get('revertRevisionId') ?? undefined)
    : null;
  const id = routeId(mode === 'revision' ? params.revisionId : params.id);
  const entityId = routeId(params.id);
  const { user, roles, signInAgainFor } = useAuth();
  const ownerId = user?.id ?? signInAgainFor;
  const [generation, setGeneration] = useState(0);
  const editorKey = `${mode}-${id}-${sourceId}-${ownerId}-${generation}`;
  const record = useQuery({
    ...entity.get(id ?? 0),
    enabled: Boolean(user) && mode === 'edit' && id !== null,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const revision = useQuery({
    ...entity.revision(reverting ? sourceId : id),
    enabled:
      Boolean(user) &&
      (mode === 'revision' || reverting) &&
      (reverting ? sourceId !== null : id !== null),
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const query = mode === 'revision' ? revision : record;
  const recordData =
    reverting && (!record.isFetchedAfterMount || !record.isSuccess)
      ? undefined
      : record.data;
  const revisionData =
    reverting && (!revision.isFetchedAfterMount || !revision.isSuccess)
      ? undefined
      : revision.data;
  // Keep the form's original snapshot across session recovery until an explicit reload.
  const [loaded, setLoaded] = useState({
    editorKey,
    record: recordData,
    revision: revisionData,
    moderator: canModerate(roles),
  });
  const loadedRecord =
    (loaded.editorKey === editorKey ? loaded.record : undefined) ?? recordData;
  const loadedRevision =
    (loaded.editorKey === editorKey ? loaded.revision : undefined) ??
    revisionData;
  if (
    loaded.editorKey !== editorKey ||
    loadedRecord !== loaded.record ||
    loadedRevision !== loaded.revision
  )
    setLoaded({
      editorKey,
      record: loadedRecord,
      revision: loadedRevision,
      moderator: canModerate(roles),
    });
  let initial =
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
  if (
    reverting &&
    (sourceId === null || search.getAll('revertRevisionId').length !== 1)
  )
    return <ErrorPanel error={new Error('Invalid source revision ID.')} />;
  if (mode !== 'create' && (!initial || (reverting && !loadedRevision))) {
    if (signInAgainFor !== null)
      return <EditorSignInNotice userId={signInAgainFor} />;
    if (query.isError) return <QueryFeedback query={query} />;
    if (reverting && revision.isError)
      return <QueryFeedback query={revision} />;
    return <p role="status">Loading editor...</p>;
  }
  if (reverting && loadedRevision && loadedRecord) {
    if (
      entity.entityId(loadedRevision) !== entityId ||
      loadedRevision.status !== 'Committed' ||
      loadedRevision.version === null ||
      loadedRevision.version < 1 ||
      loadedRecord.baseRevisionId == null ||
      loadedRevision.id === loadedRecord.baseRevisionId
    )
      return (
        <ErrorPanel
          error={
            new Error(
              'Only an older committed revision of this entry can be reverted.',
            )
          }
        />
      );
    initial = {
      ...entity.revisionContent(loadedRevision),
      id: loadedRecord.id,
      baseRevisionId: loadedRecord.baseRevisionId,
    };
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
      !(
        (snapshot.createdById === ownerId && snapshot.status === 'Draft') ||
        (snapshot.status === 'Committed' &&
          (user
            ? canModerate(roles)
            : signInAgainFor !== null && loaded.moderator))
      )
    ) {
      return (
        <ErrorPanel
          error={
            new Error(
              'Only the author can edit a private draft. Only moderators can edit a committed revision.',
            )
          }
        />
      );
    }
  }
  return (
    <Form
      key={editorKey}
      mode={mode}
      id={id}
      initial={initial ?? null}
      revertVersion={
        reverting ? (loadedRevision?.version ?? undefined) : undefined
      }
      reloading={query.isFetching || (reverting && revision.isFetching)}
      reload={() => {
        void Promise.all([
          query.refetch(),
          ...(reverting ? [revision.refetch()] : []),
        ]).then((results) => {
          if (results.every((result) => result.isSuccess))
            setGeneration((current) => current + 1);
        });
      }}
    />
  );
}
