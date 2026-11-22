import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { getSession } from '@/stores/session';
import {
  deferred,
  json,
  requestBody,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { AuthForm } from './auth-form';

describe('account forms', () => {
  it('explains invalid registration input without submitting it', async () => {
    const user = userEvent.setup();
    renderRoute(<AuthForm mode="register" />, '/register', '/register');
    await user.type(screen.getByLabelText('Email'), 'contributor@example.test');
    await user.type(screen.getByLabelText('Username'), 'bad_name');
    await user.type(screen.getByLabelText('Password'), 'Valid-password-42');
    await user.type(
      screen.getByLabelText('Confirm Password'),
      'Different-password-42',
    );
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(
      await screen.findByText(
        'Username can only contain letters, numbers and hyphens (-)',
      ),
    ).toBeVisible();
    expect(screen.getByText('Passwords must match')).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('submits all signup fields once and installs a session only after email verification', async () => {
    const user = userEvent.setup();
    const pending = deferred<Response>();
    const verifying = deferred<Response>();
    const account = sessionUser([], { username: 'New-member' });
    vi.mocked(fetch)
      .mockReturnValueOnce(pending.promise)
      .mockReturnValueOnce(verifying.promise);
    const destination = '/guitars?p=2#results';
    const { router } = renderRoute(
      <StrictMode>
        <AuthForm mode="register" />
      </StrictMode>,
      `/register?redirectUrl=${encodeURIComponent(destination)}`,
      '/register',
      [{ path: '/guitars', element: <h1>Guitar directory</h1> }],
    );
    await user.type(screen.getByLabelText('Email'), 'contributor@example.test');
    await user.type(screen.getByLabelText('Username'), 'New-member');
    await user.type(screen.getByLabelText('Password'), 'Valid-password-42');
    await user.type(
      screen.getByLabelText('Confirm Password'),
      'Valid-password-42',
    );
    const submit = screen.getByRole('button', { name: 'Create account' });
    await user.click(submit);
    expect(submit).toBeDisabled();
    await user.click(submit);
    expect(fetch).toHaveBeenCalledTimes(1);
    const request = vi.mocked(fetch).mock.calls[0];
    expect(new URL(requestUrl(request?.[0])).pathname).toBe(
      '/api/account/register',
    );
    expect(request?.[1]?.method).toBe('POST');
    expect(requestBody(request?.[1])).toEqual({
      email: 'contributor@example.test',
      username: 'New-member',
      password: 'Valid-password-42',
      confirmPassword: 'Valid-password-42',
      redirectUrl: destination,
    });
    expect(new Headers(request?.[1]?.headers).get('Authorization')).toBeNull();
    pending.resolve(json(true, 202));
    expect(
      await screen.findByRole('heading', { name: 'Check your email' }),
    ).toBeVisible();
    expect(getSession().user).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
    await router.navigate(
      `/register?redirectUrl=${encodeURIComponent(destination)}#verify=valid-ticket`,
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Verifying your email...',
    );
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    const verification = vi.mocked(fetch).mock.calls[1];
    expect(new URL(requestUrl(verification?.[0])).pathname).toBe(
      '/api/account/register/verify',
    );
    expect(requestBody(verification?.[1])).toEqual({
      verification: 'valid-ticket',
    });
    expect(verification?.[1]?.method).toBe('POST');
    expect(
      new Headers(verification?.[1]?.headers).get('Authorization'),
    ).toBeNull();
    verifying.resolve(json(account, 201));
    expect(
      await screen.findByRole('heading', { name: 'Guitar directory' }),
    ).toBeVisible();
    expect(
      router.state.location.pathname +
        router.state.location.search +
        router.state.location.hash,
    ).toBe(destination);
    expect(getSession().user).toEqual(account);
    const saved: unknown = JSON.parse(localStorage.getItem('user') ?? 'null');
    expect(saved).toEqual(account);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('keeps failed login input available and allows a successful retry', async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockResolvedValueOnce(json('Invalid username or password', 401))
      .mockResolvedValueOnce(json(sessionUser()));
    renderRoute(
      <AuthForm mode="login" />,
      '/signin?redirectUrl=https%3A%2F%2Fexample.com',
      '/signin',
      [{ path: '/', element: <h1>Application home</h1> }],
    );
    await user.type(screen.getByLabelText('Username'), 'Author');
    await user.type(screen.getByLabelText('Password'), 'Valid-password-42');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      await screen.findByText('Error: Invalid username or password'),
    ).toBeVisible();
    expect(screen.getByLabelText('Username')).toHaveValue('Author');
    expect(getSession().user).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(
      await screen.findByRole('heading', { name: 'Application home' }),
    ).toBeVisible();
    await waitFor(() => expect(getSession().user?.username).toBe('Author'));
    expect(fetch).toHaveBeenCalledTimes(2);
    const request = vi.mocked(fetch).mock.calls[1];
    expect(requestBody(request?.[1])).toEqual({
      username: 'Author',
      password: 'Valid-password-42',
    });
  });
});
