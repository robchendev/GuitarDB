import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { guitarRevisionSchema } from '../types/revisions';
import type { Values } from '../types/editor';

import { invalidateGuitarQueries } from './query-keys';

type GuitarInput = Omit<Values, 'brandSearch' | 'luthierSearch'> & {
  baseRevisionId?: number | undefined;
};

export function useSaveGuitar(
  mode: 'create' | 'edit' | 'revision',
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (input: GuitarInput) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? 'guitars/create'
          : mode === 'edit'
            ? `guitars/${id}/create-revision`
            : `guitars/revisions/${id}/edit`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, guitarRevisionSchema, {
        method: mode === 'revision' ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...input,
          brandRevisionId: input.brandRevisionId ?? undefined,
          luthierRevisionId: input.luthierRevisionId ?? undefined,
          ...(mode === 'revision' ? { rowVersion } : {}),
        }),
      });
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: invalidateGuitarQueries,
  });
}
