import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router';
import { ErrorPanel } from '../../components/ErrorPanel';
import { routeId } from '../../lib/pagination';
import { useAuth } from '../auth/useAuth';
import { GuitarTabs } from '../catalog/GuitarTabs';
import { guitarOptions } from '../catalog/useGuitars';
import type { Mode } from './GuitarForm';
import { GuitarForm } from './GuitarForm';
import { guitarRevisionOptions } from './queries';

export function GuitarEditor({ mode }: { mode: Mode }) {
  const params = useParams();
  const id = routeId(mode === 'revision' ? params.revisionId : params.id);
  const entityId = routeId(params.id);
  const { user } = useAuth();
  const [generation, setGeneration] = useState(0);
  const guitar = useQuery({
    ...guitarOptions(id ?? 0),
    enabled: mode === 'edit' && id !== null,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const revision = useQuery({
    ...guitarRevisionOptions(id),
    enabled: mode === 'revision' && id !== null,
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const query = mode === 'revision' ? revision : guitar;
  if (mode !== 'create' && id === null)
    return <ErrorPanel error={new Error('Invalid guitar or revision ID.')} />;
  if (mode !== 'create' && query.isPending)
    return <p role="status">Loading editor...</p>;
  if (mode !== 'create' && query.isError)
    return (
      <ErrorPanel
        error={query.error}
        retry={() => {
          void query.refetch();
        }}
      />
    );
  const initial =
    mode === 'revision' ? revision.data : mode === 'edit' ? guitar.data : null;
  if (mode === 'revision' && revision.data) {
    const snapshot = revision.data;
    if (
      (params.id !== 'new' && entityId !== snapshot.guitarId) ||
      (params.id === 'new' && snapshot.guitarId !== null)
    ) {
      return (
        <ErrorPanel
          error={new Error('This revision does not belong to this guitar.')}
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
        <GuitarTabs
          id={mode === 'revision' ? (revision.data?.guitarId ?? null) : id}
        />
      )}
      <GuitarForm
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
