import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { guitarRevisionSchema } from '../types/revisions';
import type { GuitarInput } from '../types/editor';

import { invalidateGuitarQueries } from './query-keys';

export function useSaveGuitar(
  mode: 'create' | 'edit' | 'revision',
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (
      input: GuitarInput & { baseRevisionId?: number | undefined },
    ) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? 'guitars'
          : mode === 'edit'
            ? `guitars/${id}/revisions`
            : `guitars/revisions/${id}`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, guitarRevisionSchema, {
        method: mode === 'revision' ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...input,
          ...(mode === 'revision' ? { rowVersion } : {}),
        }),
      });
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: invalidateGuitarQueries,
  });
}
