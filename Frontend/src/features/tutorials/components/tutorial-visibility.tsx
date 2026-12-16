import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { request } from '@/lib/api-client';
import { useAuth } from '@/lib/auth';
import { assertCurrentSession, getSession } from '@/stores/session';
import { ApiError } from '@/utils/errors';
import { canModerate } from '@/utils/roles';

import type { Tutorial } from '../types/tutorial';

export function TutorialVisibility({ tutorial }: { tutorial: Tutorial }) {
  const { roles } = useAuth();
  const cache = useQueryClient();
  const mutation = useMutation({
    mutationFn: async () => {
      const token = getSession().user?.token;
      await request(`tutorials/${tutorial.id}/visibility`, z.undefined(), {
        method: 'PUT',
        body: JSON.stringify({
          isHidden: !tutorial.isHidden,
          rowVersion: tutorial.rowVersion,
        }),
      });
      assertCurrentSession(token);
    },
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['tutorials'] }),
        cache.invalidateQueries({ queryKey: ['moderation-audit'] }),
      ]);
    },
  });
  if (!canModerate(roles)) return null;
  const conflict =
    mutation.error instanceof ApiError && mutation.error.status === 409;
  return (
    <div>
      {tutorial.isHidden && <strong>Hidden</strong>}
      <button
        className={actions.secondary}
        type="button"
        disabled={mutation.isPending || conflict}
        onClick={() => mutation.mutate()}
      >
        {tutorial.isHidden ? 'Restore tutorial' : 'Hide tutorial'}
      </button>
      {mutation.error && <ErrorPanel error={mutation.error} />}
      {conflict && (
        <button
          className={actions.secondary}
          type="button"
          onClick={() => {
            void cache
              .invalidateQueries({
                queryKey: ['tutorials', 'detail', tutorial.id],
              })
              .then(() => mutation.reset());
          }}
        >
          Reload tutorial
        </button>
      )}
    </div>
  );
}
