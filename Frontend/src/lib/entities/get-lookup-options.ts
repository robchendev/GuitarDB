import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';

export const relationshipOptionSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});

export type RelationshipOption = z.infer<typeof relationshipOptionSchema>;

export function getLookupOptionsQueryOptions(
  entity: 'guitars' | 'brands' | 'luthiers',
  query: string,
  publicOnly = false,
) {
  return queryOptions({
    queryKey: [
      entity,
      'lookup',
      query,
      ...(publicOnly ? ['public'] : []),
    ] as const,
    queryFn: async ({ signal }) => {
      const search = query.trim();
      const params = new URLSearchParams();
      if (search.startsWith('#')) {
        const id = search.slice(1).trim();
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2_147_483_647)
          throw new Error('Use # followed by a positive whole-number ID.');
        params.set('id', id);
      } else {
        params.set('name', search);
      }
      return (
        await request(
          `${entity}/lookup?${params}`,
          relationshipOptionSchema.array(),
          {
            signal,
            anonymous: publicOnly,
          },
        )
      ).data;
    },
  });
}
