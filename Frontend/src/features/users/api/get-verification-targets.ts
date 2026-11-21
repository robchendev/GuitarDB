import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { requestPage } from '@/lib/pagination';

import type { VerificationInput } from '../types/verifications';

const targetSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});

export function getVerificationTargetsQueryOptions(
  type: VerificationInput['entityType'],
  query: string | null,
) {
  return queryOptions({
    queryKey: ['admin', 'verification-targets', type, query] as const,
    enabled: query !== null,
    queryFn: async ({ signal }) => {
      const search = query?.trim() ?? '';
      const params = new URLSearchParams({ page: '1', pageSize: '20' });
      if (search.startsWith('#')) {
        const id = search.slice(1).trim();
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2_147_483_647)
          throw new Error('Use # followed by a positive whole-number ID.');
        params.set('id', id);
      } else {
        params.set('name', search);
      }
      return (
        await requestPage(
          `${type.toLowerCase()}s?${params}`,
          targetSchema,
          { page: 1, pageSize: 20 },
          signal,
        )
      ).items;
    },
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
