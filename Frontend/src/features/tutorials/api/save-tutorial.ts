import { useMutation, useQueryClient } from '@tanstack/react-query';

import { request, type RequestOptions } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';

import { tutorialRevisionSchema, type TutorialInput } from '../types/tutorial';

export function useSaveTutorial(
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
  requestOptions: (input: object) => RequestOptions,
  onSaved: () => void,
  onSettled: () => void,
) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: async (input: TutorialInput & { baseRevisionId?: number }) => {
      const token = getSession().user?.token;
      let prepared = false;
      try {
        if (mode === 'revision' && rowVersion === undefined)
          throw new Error(
            'Revision version is missing. Reload before editing.',
          );
        const path =
          mode === 'create'
            ? 'tutorials'
            : mode === 'edit'
              ? `tutorials/${id}/revisions`
              : `tutorials/revisions/${id}`;
        const body = {
          ...input,
          ...(mode === 'revision' && { rowVersion }),
        };
        const options = requestOptions(body);
        prepared = true;
        const result = await request(path, tutorialRevisionSchema, {
          method: mode === 'revision' ? 'PATCH' : 'POST',
          ...options,
        });
        assertCurrentSession(token);
        onSaved();
        return result.data;
      } finally {
        if (prepared) onSettled();
      }
    },
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['tutorials'] }),
        cache.invalidateQueries({ queryKey: ['revisions'] }),
      ]);
    },
  });
}
