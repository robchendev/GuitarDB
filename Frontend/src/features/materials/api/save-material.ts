import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';
import type { RevisionContentValues } from '@/types/revisions';

import { revisionSchemaFor, type MaterialResource } from '../types/material';

import { invalidateMaterialQueries } from './query-keys';

export function useSaveMaterial(
  resource: MaterialResource,
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (input: RevisionContentValues) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? resource
          : mode === 'edit'
            ? `${resource}/${id}/revisions`
            : `${resource}/revisions/${id}`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, revisionSchemaFor(resource), {
        method: mode === 'revision' ? 'PATCH' : 'POST',
        body: JSON.stringify(
          mode === 'revision' ? { ...input, rowVersion } : input,
        ),
      });
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: () => invalidateMaterialQueries(resource),
  });
}
