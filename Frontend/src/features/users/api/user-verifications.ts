import { queryOptions, useMutation } from '@tanstack/react-query';

import { request } from '@/lib/api-client';
import { requestPage } from '@/lib/pagination';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { PageParams } from '@/types/pagination';
import { z } from 'zod';

import {
  verificationSchema,
  type VerificationInput,
} from '../types/verifications';

export function getUserVerificationsQueryOptions(
  userId: number,
  params: PageParams,
) {
  return queryOptions({
    queryKey: ['admin', 'users', userId, 'verifications', params] as const,
    queryFn: ({ signal }) =>
      requestPage(
        `admin/users/${userId}/verifications?page=${params.page}&pageSize=${params.pageSize}`,
        verificationSchema,
        params,
        signal,
      ),
  });
}

export function useChangeVerification(userId: number) {
  return useMutation({
    mutationFn: async ({
      input,
      remove,
    }: {
      input: VerificationInput;
      remove: boolean;
    }) => {
      const token = getSession().user?.token;
      await request(
        `admin/users/${userId}/verifications`,
        z.number().int().positive(),
        {
          method: remove ? 'DELETE' : 'PUT',
          body: JSON.stringify(input),
        },
      );
      assertCurrentSession(token);
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', 'users', userId, 'verifications'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['admin', 'verification-users'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['public-verifications'],
        }),
      ]),
  });
}
