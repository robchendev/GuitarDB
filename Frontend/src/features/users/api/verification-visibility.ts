import { queryOptions, useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';

import {
  verificationVisibilitySchema,
  type VerificationVisibility,
} from '../types/verifications';

export function getVerificationVisibilityQueryOptions() {
  return queryOptions({
    queryKey: ['verification-visibility'] as const,
    queryFn: async ({ signal }) =>
      (
        await request(
          'verifications/visibility',
          verificationVisibilitySchema,
          { signal },
        )
      ).data,
  });
}

export function useSaveVerificationVisibility() {
  return useMutation({
    mutationFn: async (input: VerificationVisibility) => {
      const token = getSession().user?.token;
      const result = await request(
        'verifications/visibility',
        verificationVisibilitySchema,
        {
          method: 'PUT',
          body: JSON.stringify(input),
        },
      );
      assertCurrentSession(token);
      return result.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['verification-visibility'], data);
      void queryClient.invalidateQueries({
        queryKey: ['public-verifications'],
      });
    },
  });
}
