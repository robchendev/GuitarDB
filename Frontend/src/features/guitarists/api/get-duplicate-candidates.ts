import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { requestPage } from '@/lib/pagination';

const content = {
  name: z.string(),
  description: z.string().nullable(),
};
const candidateSchema = z.union([
  z.object({
    ...content,
    guitaristId: z.number().int().positive(),
    revisionId: z.null(),
  }),
  z.object({
    ...content,
    guitaristId: z.null(),
    revisionId: z.number().int().positive(),
  }),
]);

export function getDuplicateCandidatesQueryOptions(
  revisionId: number | null,
  page: number,
) {
  const params = { page, pageSize: 10 };
  return queryOptions({
    queryKey: ['guitarists', 'duplicate-candidates', revisionId, page] as const,
    queryFn: ({ signal }) =>
      requestPage(
        `guitarists/revisions/${revisionId}/duplicate-candidates?page=${page}&pageSize=10`,
        candidateSchema,
        params,
        signal,
      ),
  });
}
