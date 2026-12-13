import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { queryClient } from '@/lib/react-query';
import { assertCurrentSession, getSession } from '@/stores/session';
import type { RevisionMetadataWithEntityIdentifier } from '@/types/revisions';

export function useDiscardDraft() {
  return useMutation({
    mutationFn: async (draft: RevisionMetadataWithEntityIdentifier) => {
      const token = getSession().user?.token;
      await request(`revisions/${draft.id}/draft`, z.undefined(), {
        method: 'DELETE',
        body: JSON.stringify({ rowVersion: draft.rowVersion }),
      });
      assertCurrentSession(token);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['revisions', 'drafts'] }),
  });
}
