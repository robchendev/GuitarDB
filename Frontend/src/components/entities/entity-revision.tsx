import { useQuery } from '@tanstack/react-query';
import { useState, type ComponentType, type ReactNode } from 'react';
import { Navigate, useLocation, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { useAuth } from '@/lib/auth';
import type {
  EntityContentDefinition,
  EntityDiff,
  EntityRecord,
  EntityRevision as Revision,
  RevisionReviewProps,
} from '@/types/entities';
import { routeId } from '@/utils/pagination';

import { EntityRevisionView } from './entity-revision-view';
import { QueryFeedback } from './query-feedback';

export function EntityRevision<
  T extends EntityRecord,
  R extends Revision,
  D extends EntityDiff,
>({
  entity,
  review: Review,
  children,
}: {
  entity: EntityContentDefinition<T, R, D>;
  review?: ComponentType<RevisionReviewProps>;
  children?: ReactNode;
}) {
  const params = useParams();
  const location = useLocation();
  const navigationState: unknown = location.state;
  const firstId = routeId(params.revisionId1);
  const entityId = routeId(params.id);
  const secondId =
    params.revisionId2 === undefined ? undefined : routeId(params.revisionId2);
  const { user } = useAuth();
  const [generation, setGeneration] = useState(0);
  const first = useQuery(entity.revision(firstId));
  const current = useQuery({
    ...entity.get(entityId ?? 0),
    enabled:
      Boolean(user) &&
      entityId !== null &&
      first.data?.status === 'Committed' &&
      entity.entityId(first.data) === entityId,
  });
  const comparisonId =
    secondId === undefined ? (first.data?.parentRevisionId ?? null) : secondId;
  const second = useQuery(entity.revision(comparisonId));
  const diff = useQuery(
    entity.diff(
      first.data ? entity.entityId(first.data) : null,
      firstId,
      comparisonId,
    ),
  );
  const invalid =
    firstId === null ||
    (params.id !== 'new' && entityId === null) ||
    secondId === null;
  if (invalid)
    return (
      <ErrorPanel
        error={
          new Error(`Invalid ${entity.label.toLowerCase()} or revision ID.`)
        }
      />
    );
  if (first.isPending) return <p role="status">Loading revision...</p>;
  if (first.isError) return <QueryFeedback query={first} />;
  const snapshot = first.data;
  const snapshotEntityId = entity.entityId(snapshot);
  if (params.id === 'new' && snapshotEntityId !== null)
    return (
      <Navigate
        replace
        to={`${entity.path}/${snapshotEntityId}/revisions/${snapshot.id}`}
        state={navigationState}
      />
    );
  if (params.id !== 'new' && entityId !== snapshotEntityId)
    return (
      <ErrorPanel
        error={
          new Error(
            `This revision does not belong to this ${entity.label.toLowerCase()}.`,
          )
        }
      />
    );
  if (comparisonId !== null && snapshotEntityId === null)
    return (
      <ErrorPanel
        error={
          new Error(
            `Initial uncommitted revisions cannot be compared to another ${entity.label.toLowerCase()} revision.`,
          )
        }
      />
    );
  const compared = comparisonId !== null;
  const older =
    compared && diff.data?.changes.id.old === snapshot.id
      ? snapshot
      : second.data;
  const newer =
    compared && diff.data?.changes.id.new === second.data?.id
      ? second.data
      : snapshot;
  const editable =
    newer?.createdById === user?.id &&
    ['Draft', 'Pending'].includes(newer?.status ?? '');
  const revertible =
    Boolean(user) &&
    newer?.status === 'Committed' &&
    newer.version !== null &&
    newer.version > 0 &&
    current.data?.baseRevisionId != null &&
    newer.id !== current.data.baseRevisionId;
  const proposal = newer ?? snapshot;
  const comparedReady = compared && diff.isSuccess && second.isSuccess;
  const ready =
    !compared ||
    (comparedReady &&
      diff.data.changes.id.old === older?.id &&
      diff.data.changes.id.new === proposal.id &&
      diff.data.rowVersion === proposal.rowVersion);
  const currentComparison =
    proposal.parentRevisionId === null
      ? !compared
      : older?.id === proposal.parentRevisionId;
  const reloading =
    first.isFetching || (compared && (second.isFetching || diff.isFetching));
  const reload = () => {
    void Promise.all([
      first.refetch(),
      ...(compared ? [second.refetch(), diff.refetch()] : []),
    ]).then((results) => {
      if (results.every((result) => result.isSuccess))
        setGeneration((current) => current + 1);
    });
  };
  return (
    <>
      <EntityRevisionView
        entity={entity}
        entityId={snapshotEntityId}
        snapshot={snapshot}
        older={older}
        newer={newer ?? snapshot}
        compared={compared}
        changes={diff.data?.changes}
        editable={editable}
        revertible={revertible}
        ready={ready}
        feedback={
          <>
            {compared && (diff.isPending || second.isPending) && (
              <p role="status">Loading comparison...</p>
            )}
            {comparedReady && !ready && !reloading && (
              <ErrorPanel
                error={
                  new Error(
                    'The revision changed while the comparison was loading.',
                  )
                }
                retry={reload}
              />
            )}
            <QueryFeedback query={diff} />
            <QueryFeedback query={second} />
            <QueryFeedback query={current} />
          </>
        }
      />
      {children}
      {Review && (
        <Review
          key={`${(newer ?? snapshot).id}-${generation}`}
          revision={newer ?? snapshot}
          entityId={snapshotEntityId}
          path={entity.path}
          label={entity.label}
          ready={ready && currentComparison}
          reloading={reloading}
          reload={reload}
        />
      )}
    </>
  );
}
