import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';

export function useReviewRevision(
  path: string,
  entityId: number | null,
  revisionId: number,
  rowVersion: number,
) {
  return useMutation({
    mutationFn: async (action: 'approve' | 'reject') => {
      const token = getSession().user?.token;
      const options = { method: 'POST', body: JSON.stringify({ rowVersion }) };
      if (action === 'reject') {
        await request(`revisions/${revisionId}/reject`, z.undefined(), options);
        assertCurrentSession(token);
        return null;
      }
      const resource = path.slice(1);
      const { data } = await request(
        `${resource}/${entityId === null ? '' : `${entityId}/`}revisions/${revisionId}/approve`,
        z.object({ id: z.number().int().positive() }),
        options,
      );
      assertCurrentSession(token);
      return data.id;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [path.slice(1)] }),
        queryClient.invalidateQueries({ queryKey: ['revisions'] }),
        queryClient.invalidateQueries({
          queryKey: ['users', 'revision-statistics'],
        }),
      ]),
  });
}
