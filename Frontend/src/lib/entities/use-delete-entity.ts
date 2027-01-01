import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';

export function useDeleteEntity(
  path: string,
  invalidate: () => Promise<unknown>,
  onDeleted: () => void,
) {
  return useMutation({
    mutationFn: async (id: number) => {
      const token = getSession().user?.token;
      await request(`${path}/${id}`, z.union([z.null(), z.undefined()]), {
        method: 'DELETE',
      });
      assertCurrentSession(token);
    },
    onSuccess: () => {
      onDeleted();
      return invalidate();
    },
  });
}
