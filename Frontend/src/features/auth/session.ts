import { z } from 'zod';
import { queryClient } from '../../lib/query-client';
import { clearNotification } from '../../lib/notifications';
import { clearServerDiagnostic } from '../../lib/errors';

export const userSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().min(1),
  token: z.string().min(1),
});
export type User = z.infer<typeof userSchema>;
type Session = {
  user: User | null;
  roles: string[];
  expiresAt: number;
  notice: string | null;
};
const emptySession: Session = {
  user: null,
  roles: [],
  expiresAt: 0,
  notice: null,
};
const claimsSchema = z.object({
  exp: z.number().positive(),
  role: z.union([z.string(), z.array(z.string())]).optional(),
});

function decodeUser(value: unknown): Session {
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
  if (claims.exp * 1000 <= Date.now()) {
    throw new Error('Your session has expired. Please sign in again.');
  }
  return {
    user,
    roles: claims.role
      ? Array.isArray(claims.role)
        ? claims.role
        : [claims.role]
      : [],
    expiresAt: claims.exp * 1000,
    notice: null,
  };
}

function readStoredSession(): Session {
  let stored: string | null;
  try {
    stored = localStorage.getItem('user');
  } catch {
    return {
      ...emptySession,
      notice: 'Browser storage is unavailable. Sign-in requires local storage.',
    };
  }
  if (!stored) return emptySession;
  try {
    return decodeUser(JSON.parse(stored) as unknown);
  } catch (error) {
    let notice =
      error instanceof Error && error.message.startsWith('Your session')
        ? error.message
        : 'Your saved session is invalid. Please sign in again.';
    try {
      localStorage.removeItem('user');
    } catch {
      notice += ' The saved session could not be removed from browser storage.';
    }
    return { ...emptySession, notice };
  }
}

let session = readStoredSession();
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
  clearNotification();
  clearServerDiagnostic();
  queryClient.clear();
  listeners.forEach((listener) => listener());
}
export function setCurrentUser(value: unknown) {
  const next = decodeUser(value);
  try {
    localStorage.setItem('user', JSON.stringify(next.user));
  } catch {
    throw new Error(
      'Unable to save your session. Enable browser storage and try again.',
    );
  }
  updateSession(next);
}
export function signOut(notice: string | null = null) {
  try {
    localStorage.removeItem('user');
  } catch {
    notice =
      "Signed out here, but browser storage could not be cleared. Close other GuitarDB tabs and clear this site's storage.";
  }
  updateSession({ ...emptySession, notice });
}
export function syncSession() {
  const next = readStoredSession();
  if (
    next.user?.token !== session.user?.token ||
    next.user?.id !== session.user?.id ||
    next.user?.username !== session.user?.username ||
    next.notice
  ) {
    updateSession(next);
  }
}
export function expireSession() {
  if (session.user && session.expiresAt <= Date.now()) {
    signOut('Your session has expired. Please sign in again.');
  }
}
