import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { getSession, setCurrentUser } from '@/stores/session';
import { deferred, json, sessionUser } from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import { PasswordForm } from './password-form';

describe('password changes', () => {
  it.each([
    [
      'Current-password-42',
      'Current-password-42',
      'New password must be different than your current password',
    ],
    [
      'Replacement-password-42',
      'Different-password-42',
      'Passwords must match',
    ],
    ['short', 'short', 'Password must be at least 8 characters'],
  ])(
    'rejects invalid replacement input before sending it: %s',
    async (password, confirmation, message) => {
      setCurrentUser(sessionUser());
      const user = userEvent.setup();
      renderRoute(<PasswordForm close={vi.fn()} />);
      await user.type(
        screen.getByLabelText('Current password'),
        'Current-password-42',
      );
      await user.type(screen.getByLabelText('New password'), password);
      await user.type(
        screen.getByLabelText('Confirm new password'),
        confirmation,
      );
      await user.click(screen.getByRole('button', { name: 'Change password' }));
      expect(await screen.findByText(message)).toBeVisible();
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it('shows a rejected current password without replacing the session or closing', async () => {
    const account = sessionUser();
    setCurrentUser(account);
    vi.mocked(fetch).mockResolvedValue(json('Invalid current password.', 400));
    const close = vi.fn();
    const user = userEvent.setup();
    renderRoute(<PasswordForm close={close} />);
    await user.type(
      screen.getByLabelText('Current password'),
      'Wrong-password-42',
    );
    await user.type(
      screen.getByLabelText('New password'),
      'Replacement-password-42',
    );
    await user.type(
      screen.getByLabelText('Confirm new password'),
      'Replacement-password-42',
    );
    await user.click(screen.getByRole('button', { name: 'Change password' }));
    expect(
      await screen.findByText('Error: Invalid current password.'),
    ).toBeVisible();
    expect(getSession().user).toEqual(account);
    expect(screen.getByLabelText('New password')).toHaveValue(
      'Replacement-password-42',
    );
    expect(close).not.toHaveBeenCalled();
  });

  it('sends the password contract once and installs the returned replacement session', async () => {
    const account = sessionUser();
    setCurrentUser(account);
    const replacement = sessionUser([], {
      token: `${account.token}-password-changed`,
    });
    const pending = deferred<Response>();
    vi.mocked(fetch).mockReturnValue(pending.promise);
    const close = vi.fn();
    const user = userEvent.setup();
    renderRoute(<PasswordForm close={close} />);
    await user.type(
      screen.getByLabelText('Current password'),
      'Current-password-42',
    );
    await user.type(
      screen.getByLabelText('New password'),
      'Replacement-password-42',
    );
    await user.type(
      screen.getByLabelText('Confirm new password'),
      'Replacement-password-42',
    );
    await user.click(screen.getByRole('button', { name: 'Change password' }));
    const busy = screen.getByRole('button', { name: 'Updating...' });
    expect(busy).toBeDisabled();
    await user.click(busy);
    expect(fetch).toHaveBeenCalledTimes(1);
    const request = vi.mocked(fetch).mock.calls[0];
    expect(request?.[0]).toMatchObject({
      pathname: '/api/account/change-password',
    });
    const body: unknown = await new Response(request?.[1]?.body).json();
    expect(body).toEqual({
      currentPassword: 'Current-password-42',
      newPassword: 'Replacement-password-42',
      confirmNewPassword: 'Replacement-password-42',
    });
    pending.resolve(json(replacement));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(getSession().user?.token).toBe(replacement.token);
    expect(screen.getByLabelText('Current password')).toHaveValue('');
    expect(screen.getByLabelText('New password')).toHaveValue('');
    expect(screen.getByLabelText('Confirm new password')).toHaveValue('');
  });
});
