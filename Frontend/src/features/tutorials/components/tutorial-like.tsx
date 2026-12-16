import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useLocation, useNavigate } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { request } from '@/lib/api-client';
import { useAuth } from '@/lib/auth';
import { assertCurrentSession, getSession } from '@/stores/session';

import type { Tutorial } from '../types/tutorial';

import styles from './tutorial-detail.module.css';

export function TutorialLike({ tutorial }: { tutorial: Tutorial }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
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
        className={`${actions.secondary} ${styles.like}`}
        type="button"
        aria-pressed={tutorial.isLiked}
        disabled={mutation.isPending}
        onClick={() => {
          if (!user) {
            void navigate(
              `/signin?${new URLSearchParams({
                redirectUrl:
                  location.pathname + location.search + location.hash,
              })}`,
            );
          } else mutation.mutate();
        }}
      >
        {tutorial.isLiked ? 'Unlike' : 'Like'} · {tutorial.likeCount}
      </button>
      {mutation.error && <ErrorPanel error={mutation.error} />}
    </div>
  );
}
