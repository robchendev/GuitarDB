import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';

const luthierSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});

export function getLuthiersQueryOptions(name: string) {
  return queryOptions({
    queryKey: ['luthiers', 'lookup', name] as const,
    queryFn: async ({ signal }) =>
      (
        await request(
          `luthiers/?page=1&pageSize=5&name=${encodeURIComponent(name)}`,
          luthierSchema.array(),
          { signal },
        )
      ).data,
  });
}
