import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

import { invalidateGuitarQueries } from './query-keys';

export function useDeleteGuitar() {
  return useMutation({
    mutationFn: async (id: number) => {
      const token = getSession().user?.token;
      await request(`guitars/${id}`, z.union([z.null(), z.undefined()]), {
        method: 'DELETE',
      });
      assertCurrentSession(token);
    },
    onSuccess: invalidateGuitarQueries,
  });
}
