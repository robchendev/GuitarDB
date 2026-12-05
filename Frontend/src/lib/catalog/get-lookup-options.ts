import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';

const optionSchema = z
  .object({
    id: z.number().int().positive().nullable(),
    revisionId: z.number().int().positive().nullable().default(null),
    name: z.string(),
    brand: z.string().nullable().optional(),
  })
  .refine((value) => (value.id === null) !== (value.revisionId === null));

export type RelationshipOption = z.infer<typeof optionSchema> & {
  status?: string | undefined;
};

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
      if (!publicOnly && /^#?r[1-9]\d*$/i.test(search)) {
        const id = search.replace(/^#?r/i, '');
        if (Number(id) > 2_147_483_647)
          throw new Error('Revision ID must not exceed 2147483647.');
        params.set('revisionId', id);
      } else if (search.startsWith('#')) {
        const id = search.slice(1).trim();
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2_147_483_647)
          throw new Error('Use # followed by a positive whole-number ID.');
        params.set('id', id);
      } else {
        params.set('name', search);
      }
      return (
        await request(`${entity}/lookup?${params}`, optionSchema.array(), {
          signal,
          anonymous: publicOnly,
        })
      ).data;
    },
  });
}
