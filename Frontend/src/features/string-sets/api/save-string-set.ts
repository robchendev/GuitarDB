import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';

import {
  stringSetInput,
  stringSetRevisionSchema,
  type StringSetValues,
} from '../types/string-set';

export function useSaveStringSet(
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (values: StringSetValues) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? 'string-sets/create'
          : mode === 'edit'
            ? `string-sets/${id}/create-revision`
            : `string-sets/revisions/${id}/edit`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, stringSetRevisionSchema, {
        method: mode === 'revision' ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...stringSetInput(values), rowVersion }),
      });
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: () =>
      Promise.all(
        ['string-sets', 'guitars', 'revisions'].map((resource) =>
          queryClient.invalidateQueries({ queryKey: [resource] }),
        ),
      ),
  });
}
