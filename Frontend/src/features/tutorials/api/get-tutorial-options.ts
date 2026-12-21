import { queryOptions } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { lookupSearchParams } from '@/utils/lookup';

import { tutorialLinkSchema } from '../types/tutorial';

export function getTutorialOptions(name: string) {
  return queryOptions({
    queryKey: ['tutorials', 'lookup', name] as const,
    queryFn: async ({ signal }) =>
      (
        await request(
          `tutorials?${lookupSearchParams(name)}`,
          tutorialLinkSchema.array(),
          { signal },
        )
      ).data,
  });
}
