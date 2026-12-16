import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { request } from '@/lib/api-client';
import { useAuth } from '@/lib/auth';
import { assertCurrentSession, getSession } from '@/stores/session';

import type { Tutorial } from '../types/tutorial';

export function TutorialLike({ tutorial }: { tutorial: Tutorial }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const mutation = useMutation({
    mutationFn: async () => {
      const token = getSession().user?.token;
      await request(`tutorials/${tutorial.id}/like`, z.undefined(), {
        method: tutorial.isLiked ? 'DELETE' : 'PUT',
      });
      assertCurrentSession(token);
    },
    onSuccess: () => cache.invalidateQueries({ queryKey: ['tutorials'] }),
  });
  return (
    <div>
      <button
        type="button"
        aria-pressed={tutorial.isLiked}
        disabled={!user || mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {tutorial.isLiked ? 'Unlike' : 'Like'} · {tutorial.likeCount}
      </button>
      {mutation.error && <ErrorPanel error={mutation.error} />}
    </div>
  );
}
