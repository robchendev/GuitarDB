import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it, vi } from 'vitest';

import { getSession, setCurrentUser, signOut } from '@/stores/session';
import { deferred, json, sessionUser } from '@/testing/fixtures';

import { useLogin, useRegistrationVerification } from './auth';
import { queryClient } from './react-query';

function Wrapper({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

it.each(['login', 'verify registration'] as const)(
  'an older %s response rejects instead of overwriting a newly installed session',
  async (action) => {
    const pending = deferred<Response>();
    const fetch = vi.mocked(globalThis.fetch).mockReturnValue(pending.promise);
    const login =
      action === 'login'
        ? renderHook(() => useLogin(), {
            wrapper: Wrapper,
          }).result.current.mutateAsync({
            username: 'Author',
            password: 'Test-password-42',
          })
        : renderHook(() => useRegistrationVerification(), {
            wrapper: Wrapper,
          }).result.current.mutateAsync({
            verification: 'valid-ticket',
          });
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    const newer = sessionUser(['Admin'], { id: 2, username: 'Newer-session' });
    act(() => {
      setCurrentUser(newer);
    });
    await act(async () => {
      pending.resolve(json(sessionUser()));
      await expect(login).rejects.toThrow(
        'Your session changed. Reload before continuing.',
      );
    });
    expect(getSession().user).toEqual(newer);
    expect(JSON.parse(localStorage.getItem('user') ?? 'null')).toEqual(newer);
  },
);

it('explicit logout while an anonymous login is pending cannot be undone by the late login response', async () => {
  const pending = deferred<Response>();
  const fetch = vi.mocked(globalThis.fetch).mockReturnValue(pending.promise);
  const { result } = renderHook(() => useLogin(), {
    wrapper: Wrapper,
  });
  const login = result.current.mutateAsync({
    username: 'Author',
    password: 'Test-password-42',
  });
  await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
  act(() => {
    signOut();
  });
  await act(async () => {
    pending.resolve(json(sessionUser()));
    await expect(login).rejects.toThrow(
      'Your session changed. Reload before continuing.',
    );
  });
  expect(getSession().user).toBeNull();
  expect(localStorage.getItem('user')).toBeNull();
});

it('ordinary login from an expired in-memory session installs the new valid session', async () => {
  setCurrentUser(sessionUser());
  const later = Date.now() + 3_600_001;
  vi.spyOn(Date, 'now').mockReturnValue(later);
  const replacement = sessionUser();
  vi.mocked(fetch).mockResolvedValue(json(replacement));
  const { result } = renderHook(() => useLogin(), {
    wrapper: Wrapper,
  });
  await act(async () => {
    await result.current.mutateAsync({
      username: 'Author',
      password: 'Test-password-42',
    });
  });
  expect(getSession().user).toEqual(replacement);
  expect(JSON.parse(localStorage.getItem('user') ?? 'null')).toEqual(
    replacement,
  );
});
