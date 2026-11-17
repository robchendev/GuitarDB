import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';

import { catalogExcerptSchema } from '../types/guitar';

const specificationOptionsSchema = z.object({
  guitarTypes: catalogExcerptSchema.array(),
  bodyShapes: catalogExcerptSchema.array(),
  bracingTypes: catalogExcerptSchema.array(),
  materials: catalogExcerptSchema.array(),
  materialConstructions: catalogExcerptSchema.array(),
  materialGrades: catalogExcerptSchema.array(),
});

export function getSpecificationOptionsQueryOptions() {
  return queryOptions({
    queryKey: ['guitar-specifications'] as const,
    staleTime: Infinity,
    queryFn: async ({ signal }) =>
      (
        await request('guitars/specifications', specificationOptionsSchema, {
          signal,
        })
      ).data,
  });
}
