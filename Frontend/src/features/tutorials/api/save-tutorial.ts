import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { request, type RequestOptions } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';

import { tutorialRevisionSchema, type TutorialInput } from '../types/tutorial';

export function useSaveTutorial(
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
  requestOptions?: (input: object) => RequestOptions,
  onSaved?: () => void,
  onSettled?: () => void,
) {
  const cache = useQueryClient();
  const inFlight = useRef(false);
  return useMutation({
    mutationFn: async (input: TutorialInput & { baseRevisionId?: number }) => {
      const token = getSession().user?.token;
      if (inFlight.current)
        throw new Error('A tutorial save is already in progress.');
      inFlight.current = true;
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
        const options = requestOptions?.(body) ?? {
          body: JSON.stringify(body),
        };
        prepared = true;
        const result = await request(path, tutorialRevisionSchema, {
          method: mode === 'revision' ? 'PATCH' : 'POST',
          ...options,
        });
        assertCurrentSession(token);
        onSaved?.();
        return result.data;
      } finally {
        inFlight.current = false;
        if (prepared) onSettled?.();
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
