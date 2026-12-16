import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { request } from '@/lib/api-client';
import { assertCurrentSession, getSession } from '@/stores/session';
import { ApiError } from '@/utils/errors';

import type { PostInput, TopicInput } from '../types/discussion';

const idSchema = z.object({ id: z.number().int().positive() });

type Change =
  | { kind: 'topic'; input: TopicInput }
  | { kind: 'reply'; input: PostInput & { replyToId: number | null } }
  | { kind: 'follow'; target: string; following: boolean }
  | {
      kind: 'edit';
      postId: number;
      input: PostInput & { editedAt: string | null };
    }
  | { kind: 'visibility'; postId: number; isHidden: boolean }
  | { kind: 'delete'; postId: number };

export function useChangeDiscussion(
  endpoint: string,
  scope: readonly unknown[],
  actorId: number | undefined,
  editMethod: 'PUT' | 'PATCH' = 'PUT',
) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: async (change: Change) => {
      const user = getSession().user;
      if (!user || user.id !== actorId)
        throw new Error('Sign in with the same account before continuing.');
      const write = (value: object) => JSON.stringify(value);
      if (change.kind === 'reply' || change.kind === 'topic') {
        const { data } = await request(endpoint, idSchema, {
          method: 'POST',
          body: write(change.input),
        });
        assertCurrentSession(user.token);
        return data.id;
      }

      if (change.kind === 'follow') {
        await request(`${change.target}/subscription`, z.undefined(), {
          method: change.following ? 'PUT' : 'DELETE',
        });
        assertCurrentSession(user.token);
        return null;
      }

      const path = `${endpoint}/${change.postId}`;
      await request(
        change.kind === 'visibility' ? `${path}/visibility` : path,
        z.undefined(),
        change.kind === 'delete'
          ? { method: 'DELETE' }
          : {
              method: change.kind === 'edit' ? editMethod : 'PUT',
              body: write(
                change.kind === 'edit'
                  ? change.input
                  : { isHidden: change.isHidden },
              ),
            },
      );
      assertCurrentSession(user.token);
      return null;
    },
    onError: async (error, change) => {
      if (
        change.kind === 'edit' &&
        error instanceof ApiError &&
        error.status === 409
      )
        await cache.invalidateQueries({ queryKey: [...scope, endpoint] });
    },
    onSuccess: async (_, change) => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: [...scope, endpoint] }),
        ...(endpoint.startsWith('forums/') && change.kind !== 'follow'
          ? [
              cache.invalidateQueries({ queryKey: ['forum-topics'] }),
              cache.invalidateQueries({ queryKey: ['forum-thread'] }),
            ]
          : []),
        ...(change.kind === 'visibility' ||
        change.kind === 'delete' ||
        change.kind === 'edit'
          ? [cache.invalidateQueries({ queryKey: ['moderation-audit'] })]
          : []),
      ]);
    },
  });
}
