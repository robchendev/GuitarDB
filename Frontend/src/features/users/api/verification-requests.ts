import { queryOptions, useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { requestPage } from '@/lib/pagination';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { PageParams } from '@/types/pagination';

import {
  verificationRequestSchema,
  type VerificationRequestInput,
} from '../types/verifications';

export function getVerificationRequestsQueryOptions(params: PageParams) {
  return queryOptions({
    queryKey: ['admin', 'verification-requests', params] as const,
    queryFn: ({ signal }) =>
      requestPage(
        `admin/verification-requests?page=${params.page}&pageSize=${params.pageSize}`,
        verificationRequestSchema,
        params,
        signal,
      ),
    gcTime: 0,
  });
}

export function useSubmitVerificationRequest() {
  return useMutation({
    mutationFn: async (input: VerificationRequestInput) => {
      const token = getSession().user?.token;
      const result = await request(
        'verifications/requests',
        z.number().int().positive(),
        { method: 'POST', body: JSON.stringify(input) },
      );
      assertCurrentSession(token);
      return result.data;
    },
  });
}

export function useReviewVerificationRequest() {
  return useMutation({
    mutationFn: async ({ id, approve }: { id: number; approve: boolean }) => {
      const token = getSession().user?.token;
      await request(
        `admin/verification-requests/${id}`,
        z.number().int().positive(),
        { method: 'POST', body: JSON.stringify({ approve }) },
      );
      assertCurrentSession(token);
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['admin', 'verification-requests'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['admin', 'verification-users'],
        }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
        queryClient.invalidateQueries({ queryKey: ['public-verifications'] }),
      ]),
  });
}
