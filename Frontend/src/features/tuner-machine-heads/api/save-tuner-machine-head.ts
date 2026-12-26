import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { EditorMode } from '@/types/entities';

import {
  tunerMachineHeadInput,
  tunerMachineHeadRevisionSchema,
  type TunerMachineHeadValues,
} from '../types/tuner-machine-head';

export function useSaveTunerMachineHead(
  mode: EditorMode,
  id: number | null,
  rowVersion: number | undefined,
) {
  return useMutation({
    mutationFn: async (values: TunerMachineHeadValues) => {
      const token = getSession().user?.token;
      const path =
        mode === 'create'
          ? 'tuner-machine-heads'
          : mode === 'edit'
            ? `tuner-machine-heads/${id}/revisions`
            : `tuner-machine-heads/revisions/${id}`;
      if (mode === 'revision' && rowVersion === undefined)
        throw new Error('Revision version is missing. Reload before editing.');
      const result = await request(path, tunerMachineHeadRevisionSchema, {
        method: mode === 'revision' ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...tunerMachineHeadInput(values), rowVersion }),
      });
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: () =>
      Promise.all(
        ['tuner-machine-heads', 'guitars', 'revisions'].map((resource) =>
          queryClient.invalidateQueries({ queryKey: [resource] }),
        ),
      ),
  });
}
