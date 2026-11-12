import { useMutation } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { request } from '../../lib/api';
import {
  expireSession,
  getSession,
  setCurrentUser,
  subscribeSession,
  syncSession,
  userSchema,
} from '../../lib/session';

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

type Credentials = {
  username: string;
  password: string;
  confirmPassword?: string;
};
export function useAccount(action: 'login' | 'register') {
  return useMutation({
    mutationFn: async (credentials: Credentials) => {
      const { data } = await request(`account/${action}`, userSchema, {
        method: 'POST',
        body: JSON.stringify(credentials),
        anonymous: true,
      });
      setCurrentUser(data);
    },
  });
}
