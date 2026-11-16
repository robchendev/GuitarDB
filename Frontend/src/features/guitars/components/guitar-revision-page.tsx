import { useQuery } from '@tanstack/react-query';
import { Navigate, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { revisionPath } from '@/config/paths';
import { useAuth } from '@/lib/auth';
import { routeId } from '@/utils/pagination';

import { getGuitarRevisionQueryOptions } from '../api/get-revision';
import { getGuitarDiffQueryOptions } from '../api/get-revision-diff';

import { GuitarRevisionView } from './guitar-revision-view';

export function GuitarRevisionPage() {
  const params = useParams();
  const firstId = routeId(params.revisionId1);
  const entityId = routeId(params.id);
  const secondId =
    params.revisionId2 === undefined ? undefined : routeId(params.revisionId2);
  const { user } = useAuth();
  const first = useQuery(getGuitarRevisionQueryOptions(firstId));
  const comparisonId =
    secondId === undefined ? (first.data?.parentRevisionId ?? null) : secondId;
  const second = useQuery(getGuitarRevisionQueryOptions(comparisonId));
  const diff = useQuery(
    getGuitarDiffQueryOptions(
      first.data?.guitarId ?? null,
      firstId,
      comparisonId,
    ),
  );
  const invalid =
    firstId === null ||
    (params.id !== 'new' && entityId === null) ||
    secondId === null;
  if (invalid)
    return <ErrorPanel error={new Error('Invalid guitar or revision ID.')} />;
  if (first.isPending) return <p role="status">Loading revision...</p>;
  if (first.isError)
    return (
      <ErrorPanel
        error={first.error}
        retry={() => {
          void first.refetch();
        }}
      />
    );
  const snapshot = first.data;
  if (params.id === 'new' && snapshot.guitarId !== null)
    return <Navigate replace to={revisionPath(snapshot)} />;
  if (params.id !== 'new' && entityId !== snapshot.guitarId)
    return (
      <ErrorPanel
        error={new Error('This revision does not belong to this guitar.')}
      />
    );
  if (comparisonId !== null && snapshot.guitarId === null)
    return (
      <ErrorPanel
        error={
          new Error(
            'Initial uncommitted revisions cannot be compared to another guitar revision.',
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
  return (
    <GuitarRevisionView
      snapshot={snapshot}
      older={older}
      newer={newer ?? snapshot}
      compared={compared}
      changes={diff.data?.changes}
      editable={editable}
      ready={!compared || (diff.isSuccess && second.isSuccess)}
      feedback={
        <>
          {compared && (diff.isPending || second.isPending) && (
            <p role="status">Loading comparison...</p>
          )}
          {diff.isError && (
            <ErrorPanel
              error={diff.error}
              retry={() => {
                void diff.refetch();
              }}
            />
          )}
          {second.isError && (
            <ErrorPanel
              error={second.error}
              retry={() => {
                void second.refetch();
              }}
            />
          )}
        </>
      }
    />
  );
}
