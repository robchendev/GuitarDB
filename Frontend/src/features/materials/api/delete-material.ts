import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { invalidateMaterialQueries } from './query-keys';

export function useDeleteMaterial() {
  return useMutation({
    mutationFn: async (id: number) => {
      const token = getSession().user?.token;
      await request(`materials/${id}`, z.undefined(), {
        method: 'DELETE',
      });
      assertCurrentSession(token);
    },
    onSuccess: () => invalidateMaterialQueries('materials'),
  });
}
