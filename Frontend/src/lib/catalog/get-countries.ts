import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';

const countrySchema = z.object({
  id: z.string(),
  name: z.string(),
});

export type Country = z.infer<typeof countrySchema>;

export function getCountriesQueryOptions() {
  return queryOptions({
    queryKey: ['countries', 'lookup'] as const,
    queryFn: async ({ signal }) =>
      (await request('countries', countrySchema.array(), { signal })).data,
    staleTime: Infinity,
  });
}
