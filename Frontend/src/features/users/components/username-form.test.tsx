import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { getSession, setCurrentUser } from '@/stores/session';
import { deferred, json, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { UsernameForm } from './username-form';

describe('username changes', () => {
  it.each([
    ['Author', 'New username must be different than your current username'],
    ['bad_name', 'Username can only contain letters, numbers and hyphens (-)'],
    ['ab', 'Username must be at least 3 characters'],
  ])('explains why %s cannot be submitted', async (name, message) => {
    setCurrentUser(sessionUser());
    const user = userEvent.setup();
    renderRoute(<UsernameForm close={vi.fn()} />);
    await user.type(screen.getByLabelText('New Username'), name);
    await user.type(screen.getByLabelText('Password'), 'Current-password-42');
    await user.click(screen.getByRole('button', { name: 'Change username' }));
    expect(await screen.findByText(message)).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
    expect(getSession().user?.username).toBe('Author');
  });

  it('retains the session and input when the server enforces the cooldown', async () => {
    const account = sessionUser();
    setCurrentUser(account);
    vi.mocked(fetch).mockResolvedValue(
      json('Username can only be changed once per week.', 400),
    );
    const close = vi.fn();
    const user = userEvent.setup();
    renderRoute(<UsernameForm close={close} />);
    await user.type(screen.getByLabelText('New Username'), 'Renamed');
    await user.type(screen.getByLabelText('Password'), 'Current-password-42');
    await user.click(screen.getByRole('button', { name: 'Change username' }));
    expect(
      await screen.findByText(
        'Error: Username can only be changed once per week.',
      ),
    ).toBeVisible();
    expect(screen.getByLabelText('New Username')).toHaveValue('Renamed');
    expect(getSession().user).toEqual(account);
    expect(close).not.toHaveBeenCalled();
  });

  it('submits once and replaces account state only after success', async () => {
    const account = sessionUser();
    setCurrentUser(account);
    queryClient.setQueryData(['private', 'before-rename'], { owner: 'Author' });
    const replacement = sessionUser([], {
      username: 'Renamed',
      token: `${account.token}-renamed`,
    });
    const pending = deferred<Response>();
    vi.mocked(fetch).mockReturnValue(pending.promise);
    const close = vi.fn();
    const user = userEvent.setup();
    renderRoute(<UsernameForm close={close} />);
    await user.type(screen.getByLabelText('New Username'), 'Renamed');
    await user.type(screen.getByLabelText('Password'), 'Current-password-42');
    await user.click(screen.getByRole('button', { name: 'Change username' }));
    const busy = screen.getByRole('button', { name: 'Updating...' });
    expect(busy).toBeDisabled();
    await user.click(busy);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(getSession().user).toEqual(account);
    const request = vi.mocked(fetch).mock.calls[0];
    expect(request?.[0]).toMatchObject({
      pathname: '/api/account/change-username',
    });
    const body: unknown = await new Response(request?.[1]?.body).json();
    expect(body).toEqual({
      newUsername: 'Renamed',
      password: 'Current-password-42',
    });
    expect(new Headers(request?.[1]?.headers).get('Authorization')).toBe(
      `Bearer ${account.token}`,
    );
    pending.resolve(json(replacement));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(getSession().user).toEqual(replacement);
    expect(
      queryClient.getQueryData(['private', 'before-rename']),
    ).toBeUndefined();
    expect(screen.getByLabelText('New Username')).toHaveValue('');
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });
});
