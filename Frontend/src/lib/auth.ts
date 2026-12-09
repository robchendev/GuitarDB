import { useMutation } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { z } from 'zod';

import { apiUrl } from '@/config/env';
import {
  expireSession,
  getSession,
  setCurrentUser,
  subscribeSession,
  syncSession,
} from '@/stores/session';
import type { Credentials, Session, User } from '@/types/auth';
import { userSchema } from '@/types/auth';

import { request } from './api-client';

function installSession(
  user: User,
  session: Session,
  expectedUserId: number | null,
) {
  if (getSession() !== session)
    throw new Error('Your session changed. Reload before continuing.');
  if (expectedUserId !== null && user.id !== expectedUserId)
    throw new Error('Sign in with the same account you were editing with.');
  setCurrentUser(user);
}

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

function useSessionRequest<T>(path: string, expectedUserId: number | null) {
  return useMutation({
    gcTime: 0,
    mutationFn: async (input: T) => {
      expireSession();
      const session = getSession();
      const { data } = await request(path, userSchema, {
        method: 'POST',
        body: JSON.stringify(input),
        anonymous: true,
      });
      installSession(data, session, expectedUserId);
    },
  });
}

export function useLogin(expectedUserId: number | null = null) {
  return useSessionRequest<Credentials>('account/login', expectedUserId);
}

export function useRegistrationVerification() {
  return useSessionRequest<{ verification: string }>(
    'account/register/verify',
    null,
  );
}

export function useRegister() {
  return useMutation({
    gcTime: 0,
    mutationFn: async (
      input: Credentials & {
        email: string;
        confirmPassword: string;
        redirectUrl: string;
      },
    ) => {
      await request('account/register', z.literal(true), {
        method: 'POST',
        body: JSON.stringify(input),
        anonymous: true,
      });
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    gcTime: 0,
    mutationFn: (input: { email: string }) =>
      request('account/forgot-password', z.literal(true), {
        method: 'POST',
        body: JSON.stringify(input),
        anonymous: true,
      }),
  });
}

export function useResetPassword() {
  return useMutation({
    gcTime: 0,
    mutationFn: (input: {
      userId: number;
      token: string;
      newPassword: string;
      confirmNewPassword: string;
    }) =>
      request('account/reset-password', z.literal(true), {
        method: 'POST',
        body: JSON.stringify(input),
        anonymous: true,
      }),
  });
}

export function useRegistrationEmail() {
  return useMutation({
    mutationFn: async (input: {
      email: string;
      google?: boolean;
      redirectUrl?: string;
    }) =>
      request('account/registration-email', z.literal(true), {
        method: 'POST',
        body: JSON.stringify(input),
        anonymous: true,
      }),
  });
}

export function googleSignInUrl(
  redirectUrl: string,
  expectedUserId: number | null,
) {
  if (
    import.meta.env.VITE_GOOGLE_SIGN_IN !== 'true' ||
    apiUrl.origin !== window.location.origin
  )
    return undefined;
  const url = new URL('account/google/start', apiUrl);
  url.searchParams.set('redirectUrl', redirectUrl);
  if (expectedUserId !== null)
    url.searchParams.set('reauthenticate', String(expectedUserId));
  return url.href;
}

const googleSignInSchema = z.object({
  user: userSchema.nullable(),
  verificationEmail: z.email().nullable(),
});

export function useGoogleAccount(expectedUserId: number | null) {
  return useMutation({
    mutationFn: async (input: {
      username: string | undefined;
      verification: string | undefined;
    }) => {
      expireSession();
      const session = getSession();
      const { data } = await request(
        'account/google/complete',
        googleSignInSchema,
        {
          method: 'POST',
          body: JSON.stringify({ ...input, expectedUserId }),
          anonymous: true,
        },
      );
      if (data.user) installSession(data.user, session, expectedUserId);
      return data;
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
