import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';

export function useMarkReviewed() {
  return useMutation({
    mutationFn: ({ id, rowVersion }: { id: number; rowVersion: number }) =>
      request(`revisions/${id}/reviewed`, z.number(), {
        method: 'POST',
        body: JSON.stringify({ rowVersion }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['recent-changes'] }),
  });
}
