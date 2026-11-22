import { useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { getSpecificationOptionsQueryOptions } from '@/lib/catalog/get-specification-options';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';
import { catalogExcerptSchema } from '@/types/catalog';
import { ApiError } from '@/utils/errors';

import type { MaterialCatalogType } from '../types/material-catalog';

export function useSaveMaterialLookup() {
  return useMutation({
    mutationFn: async ({
      type,
      name,
      id,
    }: {
      type: MaterialCatalogType;
      name: string;
      id?: number;
    }) => {
      const token = getSession().user?.token;
      const result = await request(
        `materialcatalog/${type}${id === undefined ? '' : `/${id}`}`,
        catalogExcerptSchema,
        {
          method: id === undefined ? 'POST' : 'PUT',
          body: JSON.stringify({ name }),
        },
      );
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: getSpecificationOptionsQueryOptions().queryKey,
      });
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409)
        await queryClient.invalidateQueries({
          queryKey: getSpecificationOptionsQueryOptions().queryKey,
        });
    },
  });
}
