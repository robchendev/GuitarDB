import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';

import {
  pickupInput,
  pickupRevisionSchema,
  type PickupValues,
} from '../types/pickup';

export function useSavePickup(
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (values: PickupValues) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? 'pickups/create'
          : mode === 'edit'
            ? `pickups/${id}/create-revision`
            : `pickups/revisions/${id}/edit`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, pickupRevisionSchema, {
        method: mode === 'revision' ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...pickupInput(values), rowVersion }),
      });
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: () =>
      Promise.all(
        ['pickups', 'guitars', 'revisions'].map((resource) =>
          queryClient.invalidateQueries({ queryKey: [resource] }),
        ),
      ),
  });
}
