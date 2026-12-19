import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';

import {
  tutorialRevisionInput,
  tutorialRevisionSchema,
  type TutorialInput,
} from '../types/tutorial';

export function useSaveTutorial(
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
) {
  const cache = useQueryClient();
  const saving = useRef(false);
  return useMutation({
    mutationFn: async (input: TutorialInput & { baseRevisionId?: number }) => {
      const token = getSession().user?.token;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      if (saving.current)
        throw new Error('A tutorial save is already in progress.');
      const path =
        mode === 'create'
          ? 'tutorials'
          : mode === 'edit'
            ? `tutorials/${id}/revisions`
            : `tutorials/revisions/${id}`;
      saving.current = true;
      try {
        const result = await request(path, tutorialRevisionSchema, {
          method: mode === 'revision' ? 'PATCH' : 'POST',
          body: JSON.stringify({
            ...tutorialRevisionInput(input),
            ...(mode === 'revision' && { rowVersion }),
          }),
        });
        assertCurrentSession(token);
        return result.data;
      } finally {
        saving.current = false;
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
