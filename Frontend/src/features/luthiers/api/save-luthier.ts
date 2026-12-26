import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';

import type { Values } from '../types/editor';
import { revisionInput } from '../types/editor';
import { luthierRevisionSchema } from '../types/revisions';

import { invalidateLuthierQueries } from './query-keys';

export function useSaveLuthier(
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (input: Values) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? 'luthiers'
          : mode === 'edit'
            ? `luthiers/${id}/revisions`
            : `luthiers/revisions/${id}`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, luthierRevisionSchema, {
        method: mode === 'revision' ? 'PATCH' : 'POST',
        body: JSON.stringify(
          mode === 'revision'
            ? { ...revisionInput(input), rowVersion }
            : revisionInput(input),
        ),
      });
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: invalidateLuthierQueries,
  });
}
