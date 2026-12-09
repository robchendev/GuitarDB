import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';

import type { Values } from '../types/editor';
import { revisionInput } from '../types/editor';
import { guitaristRevisionSchema } from '../types/revisions';

import { invalidateGuitaristQueries } from './query-keys';

export function useSaveGuitarist(
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (input: Values) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? 'guitarists/create'
          : mode === 'edit'
            ? `guitarists/${id}/create-revision`
            : `guitarists/revisions/${id}/edit`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, guitaristRevisionSchema, {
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
    onSuccess: invalidateGuitaristQueries,
  });
}
