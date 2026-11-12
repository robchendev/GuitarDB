import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useSessionSync } from '@/lib/auth';
import { queryClient } from '@/lib/react-query';
import { sessionUser } from '@/testing/fixtures';

import {
  getServerDiagnostic,
  reportServerDiagnostic,
} from './server-diagnostics';
import {
  assertCurrentSession,
  expireSession,
  getSession,
  setCurrentUser,
  signOut,
  syncSession,
} from './session';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  signOut();
});

describe('application session lifecycle', () => {
  it('restores a valid stored session and roles', () => {
    const user = sessionUser(['Admin', 'Moderator']);
    localStorage.setItem('user', JSON.stringify(user));
    syncSession();
    expect(getSession().user).toEqual(user);
    expect(getSession().roles).toEqual(['Admin', 'Moderator']);
    expect(() => assertCurrentSession(user.token)).not.toThrow();
    expect(() => assertCurrentSession('stale')).toThrow('Your session changed');
  });

  it.each(['{', '{}', JSON.stringify({ ...sessionUser(), token: 'bad' })])(
    'refuses and removes malformed stored session %s',
    (value) => {
      localStorage.setItem('user', value);
      syncSession();
      expect(getSession().user).toBeNull();
      expect(getSession().notice).toContain('saved session is invalid');
      expect(localStorage.getItem('user')).toBeNull();
    },
  );

  it('clears protected cache and diagnostics when the expiry timer fires', () => {
    vi.useFakeTimers();
    setCurrentUser(sessionUser(['Admin']));
    queryClient.setQueryData(['private-revisions'], ['private result']);
    reportServerDiagnostic({
      statusCode: 500,
      message: 'private',
      details: 'details',
    });
    const hook = renderHook(useSessionSync);
    act(() => {
      vi.advanceTimersByTime(3_600_001);
    });
    expect(getSession().user).toBeNull();
    expect(getSession().notice).toContain('expired');
    expect(queryClient.getQueryData(['private-revisions'])).toBeUndefined();
    expect(getServerDiagnostic()).toBeNull();
    hook.unmount();
  });

  it('rejects expired saved data and expired in-memory sessions before a request', () => {
    vi.useFakeTimers();
    const user = sessionUser();
    setCurrentUser(user);
    vi.advanceTimersByTime(3_600_001);
    expireSession();
    expect(getSession().user).toBeNull();
    localStorage.setItem('user', JSON.stringify(user));
    syncSession();
    expect(getSession().notice).toContain('expired');
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('cross-tab logout clears cached private data and diagnostics', () => {
    setCurrentUser(sessionUser(['Admin']));
    queryClient.setQueryData(['private'], 'secret result');
    reportServerDiagnostic({
      statusCode: 500,
      message: 'private',
      details: null,
    });
    const hook = renderHook(useSessionSync);
    localStorage.removeItem('user');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'user' }));
    });
    expect(getSession().user).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(getServerDiagnostic()).toBeNull();
    hook.unmount();
  });

  it('surfaces storage read, write and removal failures without pretending to persist sign-in', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => setCurrentUser(sessionUser())).toThrow(
      'Unable to save your session',
    );
    expect(getSession().user).toBeNull();
    vi.restoreAllMocks();
    setCurrentUser(sessionUser());
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    syncSession();
    expect(getSession().notice).toContain('Browser storage is unavailable');
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    signOut();
    expect(getSession().user).toBeNull();
    expect(getSession().notice).toContain(
      'browser storage could not be cleared',
    );
  });
});
