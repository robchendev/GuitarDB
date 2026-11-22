import toast from 'react-hot-toast';
import { z } from 'zod';

import { queryClient } from '@/lib/react-query';
import type { Session } from '@/types/auth';
import { userSchema } from '@/types/auth';

import { clearServerDiagnostic } from './server-diagnostics';

const emptySession: Session = {
  user: null,
  roles: [],
  expiresAt: 0,
  signInAgainFor: null,
};

const recoverySchema = z.object({
  signInAgainFor: z.number().int().positive(),
});
const claimsSchema = z.object({
  exp: z.number().positive(),
  role: z.union([z.string(), z.array(z.string())]).optional(),
});

function decodeUser(value: unknown) {
  const user = userSchema.parse(value);
  const parts = user.token.split('.');
  const payload = parts[1];
  if (parts.length !== 3 || !payload || !parts[2]) {
    throw new Error('Invalid session token.');
  }
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const claims = claimsSchema.parse(
    JSON.parse(new TextDecoder().decode(bytes)) as unknown,
  );
  return {
    user,
    roles: claims.role
      ? Array.isArray(claims.role)
        ? claims.role
        : [claims.role]
      : [],
    expiresAt: claims.exp * 1000,
    signInAgainFor: null,
  } satisfies Session;
}

function suspendSession(userId: number): Session {
  try {
    // Replace the credential atomically so other tabs can distinguish expiry from sign-out.
    localStorage.setItem('user', JSON.stringify({ signInAgainFor: userId }));
  } catch {
    console.warn('Session expiry could not be synced between tabs.');
    try {
      localStorage.removeItem('user');
    } catch {
      console.warn(
        'The invalid credential could not be removed from browser storage.',
      );
    }
  }
  return { ...emptySession, signInAgainFor: userId };
}

function readStoredSession(): Session {
  let stored: string | null;
  try {
    stored = localStorage.getItem('user');
  } catch {
    console.warn(
      'Browser storage is unavailable. Sign-in requires local storage.',
    );
    return emptySession;
  }
  if (!stored) return emptySession;
  try {
    const value: unknown = JSON.parse(stored);
    const recovery = recoverySchema.safeParse(value);
    if (recovery.success)
      return { ...emptySession, signInAgainFor: recovery.data.signInAgainFor };
    const next = decodeUser(value);
    if (next.expiresAt > Date.now()) return next;
    console.warn('Your saved session has expired. Please sign in again.');
    return suspendSession(next.user.id);
  } catch {
    let notice = 'Your saved session is invalid. Please sign in again.';
    try {
      localStorage.removeItem('user');
    } catch {
      notice += ' The saved session could not be removed from browser storage.';
    }
    console.warn(notice);
    return emptySession;
  }
}

let session = readStoredSession();
if (!session.user) session = emptySession;

const listeners = new Set<() => void>();

export function getSession() {
  return session;
}

export function assertCurrentSession(token: string | undefined) {
  if (!token || session.user?.token !== token)
    throw new Error('Your session changed. Reload before continuing.');
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function updateSession(next: Session) {
  session = next;
  toast.remove();
  clearServerDiagnostic();
  queryClient.clear();
  listeners.forEach((listener) => listener());
}

export function setCurrentUser(value: unknown) {
  const next = decodeUser(value);
  if (next.expiresAt <= Date.now()) {
    throw new Error('Your session has expired. Please sign in again.');
  }
  try {
    localStorage.setItem('user', JSON.stringify(next.user));
  } catch {
    throw new Error(
      'Unable to save your session. Enable browser storage and try again.',
    );
  }
  updateSession(next);
}

export function signOut() {
  try {
    localStorage.removeItem('user');
  } catch {
    console.warn(
      "Signed out here, but browser storage could not be cleared. Close other GuitarDB tabs and clear this site's storage.",
    );
  }
  updateSession({ ...emptySession });
}

function applyStoredSession(stored: Session) {
  // A recovering tab must not replace its editor with another account's session.
  if (
    session.signInAgainFor !== null &&
    stored.user?.id !== session.signInAgainFor
  )
    return;

  const previousUserId = session.user?.id ?? session.signInAgainFor;
  const next =
    stored.user || stored.signInAgainFor === previousUserId
      ? stored
      : emptySession;
  if (
    next.user?.token !== session.user?.token ||
    next.user?.id !== session.user?.id ||
    next.user?.username !== session.user?.username ||
    next.signInAgainFor !== session.signInAgainFor
  ) {
    updateSession(next);
  }
}

export function syncSession() {
  if (!expireSession()) applyStoredSession(readStoredSession());
}

export function requireSignIn() {
  const { user } = session;
  if (!user) return;
  const stored = readStoredSession();
  const storedUserId = stored.user?.id ?? stored.signInAgainFor;
  if (stored.user?.token === user.token) {
    updateSession(suspendSession(user.id));
  } else if (storedUserId !== null && storedUserId !== user.id) {
    updateSession({ ...emptySession, signInAgainFor: user.id });
  } else {
    applyStoredSession(stored);
  }
}

export function expireSession() {
  if (!session.user || session.expiresAt > Date.now()) return false;
  requireSignIn();
  return true;
}
