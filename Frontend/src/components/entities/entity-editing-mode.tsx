import { useMutation, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { request } from '@/lib/api-client';
import { useAuth } from '@/lib/auth';
import {
  entityLockPath,
  entityLockQueryOptions,
} from '@/lib/contribution-permissions';
import { queryClient } from '@/lib/react-query';
import { canModerate } from '@/utils/roles';

export function EntityEditingMode(props: {
  type: string;
  id: number;
  children?: ReactNode;
}) {
  const { roles } = useAuth();
  return canModerate(roles) ? <EditingMode {...props} /> : null;
}

function EditingMode({
  type,
  id,
  children,
}: {
  type: string;
  id: number;
  children?: ReactNode;
}) {
  const query = useQuery(entityLockQueryOptions(type, id));
  const update = useMutation({
    mutationFn: async () => {
      if (!query.data) throw new Error('Load the current editing mode first.');
      await request(entityLockPath(type, id), z.number(), {
        method: 'PUT',
        body: JSON.stringify({ ...query.data, isLocked: !query.data.isLocked }),
      });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['entity-lock', type, id] }),
  });
  return (
    <section aria-label="Editing mode">
      {query.data && (
        <p>Editing mode: {query.data.isLocked ? 'Locked' : 'Unlocked'}</p>
      )}
      <button
        className={actions.secondary}
        type="button"
        disabled={!query.data || update.isPending}
        onClick={() => update.mutate()}
      >
        {query.data?.isLocked ? 'Unlock entry' : 'Lock entry'}
      </button>{' '}
      {children}
      {query.isError && (
        <ErrorPanel error={query.error} retry={() => void query.refetch()} />
      )}
      {update.isError && (
        <ErrorPanel error={update.error} retry={() => void query.refetch()} />
      )}
    </section>
  );
}
