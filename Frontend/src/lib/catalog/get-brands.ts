import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';

const brandSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});

export function getBrandsQueryOptions(name: string) {
  return queryOptions({
    queryKey: ['brands', 'lookup', name] as const,
    queryFn: async ({ signal }) =>
      (
        await request(
          `brands/?page=1&pageSize=5&name=${encodeURIComponent(name)}`,
          brandSchema.array(),
          { signal },
        )
      ).data,
  });
}
