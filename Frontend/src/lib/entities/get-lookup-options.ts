import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { lookupSearchParams } from '@/utils/lookup';

export const relationshipOptionSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  brand: z.string().nullable().optional(),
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
      const params = lookupSearchParams(query);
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
