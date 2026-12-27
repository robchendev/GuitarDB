import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { requestPage } from '@/lib/pagination';
import type { PageParams } from '@/types/pagination';
import { z } from 'zod';
import { catalogExcerptSchema } from '@/types/catalog';

export type GuitarSpecificationResource =
  | 'guitar-body-shapes'
  | 'guitar-bracing-types'
  | 'materials'
  | 'material-construction-grades';

export const definitionValueSchema = catalogExcerptSchema.extend({
  description: z.string().nullable().optional(),
});
export type DefinitionValue = z.infer<typeof definitionValueSchema>;

export const definitionLabels = {
  'guitar-body-shapes': { label: 'body shape', heading: 'Body shapes' },
  'guitar-bracing-types': { label: 'bracing type', heading: 'Bracing types' },
  materials: { label: 'material', heading: 'Materials' },
  'material-construction-grades': {
    label: 'construction grade',
    heading: 'Construction / Grade',
  },
};

export function getGuitarSpecificationValuesQueryOptions(
  resource: GuitarSpecificationResource,
  params: PageParams,
) {
  return queryOptions({
    queryKey: [resource, 'management', params],
    queryFn: async ({ signal }) => {
      if (
        resource === 'materials' ||
        resource === 'material-construction-grades'
      )
        return await requestPage(
          `${resource}?page=${params.page}&pageSize=${params.pageSize}`,
          definitionValueSchema,
          params,
          signal,
        );
      return {
        items: (
          await request(resource, definitionValueSchema.array(), { signal })
        ).data,
        pagination: undefined,
      };
    },
  });
}
