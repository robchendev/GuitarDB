import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';

export function useDeleteMaterial() {
  return useMutation({
    mutationFn: async (id: number) => {
      const token = getSession().user?.token;
      await request(`materialcatalog/materials/${id}`, z.undefined(), {
        method: 'DELETE',
      });
      assertCurrentSession(token);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: getSpecificationOptionsQueryOptions().queryKey,
      });
    },
  });
}
