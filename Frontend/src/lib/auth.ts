import { useMutation } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { z } from 'zod';

import {
  expireSession,
  getSession,
  setCurrentUser,
  subscribeSession,
  syncSession,
} from '@/stores/session';
import type { Credentials } from '@/types/auth';
import { userSchema } from '@/types/auth';

import { request } from './api-client';

export function useAuth() {
  return useSyncExternalStore(subscribeSession, getSession);
}

export function useSessionSync() {
  const { expiresAt } = useAuth();
  useEffect(() => {
    const sync = () => syncSession();
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'user' || event.key === null) sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    const timer = expiresAt
      ? window.setTimeout(
          expireSession,
          Math.min(Math.max(0, expiresAt - Date.now()), 2_147_483_647),
        )
      : undefined;
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
      window.clearTimeout(timer);
    };
  }, [expiresAt]);
}

export function useAccount(
  action: 'login' | 'register',
  expectedUserId: number | null = null,
) {
  return useMutation({
    mutationFn: async (credentials: Credentials) => {
      expireSession();
      const session = getSession();
      const { data } = await request(`account/${action}`, userSchema, {
        method: 'POST',
        body: JSON.stringify(credentials),
        anonymous: true,
      });
      if (getSession() !== session)
        throw new Error('Your session changed. Reload before continuing.');
      if (expectedUserId !== null && data.id !== expectedUserId)
        throw new Error('Sign in with the same account you were editing with.');
      setCurrentUser(data);
    },
  });
}

export const usernameSchema = z
  .string()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be at most 20 characters')
  .regex(
    /^[a-zA-Z0-9-]+$/,
    'Username can only contain letters, numbers and hyphens (-)',
  );

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(64, 'Password must be at most 64 characters');
